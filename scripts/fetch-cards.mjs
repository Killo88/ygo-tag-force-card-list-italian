// Per-card wikitext, in two passes.
//
// Only ~1000 of the 2473 cards have a game-specific "<Name> (Tag Force 1)" page
// (these are the wiki's dead links). That page is preferred when it exists,
// because it carries the in-game 2006 lore, rarity and genres. Everything else
// falls back to the card's generic Yugipedia page.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fetchManyWikitext } from './lib/api.mjs';
import { stripSuffix } from './lib/normalize.mjs';

const gallery = JSON.parse(readFileSync('data/raw/gallery.json', 'utf8'));
const overrides = existsSync('data/overrides.json')
  ? JSON.parse(readFileSync('data/overrides.json', 'utf8')).pageOverrides ?? {}
  : {};
const tfTitles = [...new Set(gallery.map((c) => c.page))];

const progress = (label) => (done, total) => process.stdout.write(`\r  ${label} ${done}/${total}`);

console.log(`pass 1: ${tfTitles.length} "(Tag Force 1)" pages`);
const tfPages = await fetchManyWikitext(tfTitles, { onProgress: progress('tag-force') });
process.stdout.write('\n');

const needFallback = tfTitles.filter((t) => !tfPages.get(t));
// A few card names collide with Booster Pack names; overrides point at the card page.
const genericTitles = [...new Set(needFallback.map((t) => {
  const bare = stripSuffix(t);
  return overrides[bare] ?? bare;
}))];

console.log(`pass 2: ${genericTitles.length} generic card pages`);
const genericPages = await fetchManyWikitext(genericTitles, { onProgress: progress('generic ') });
process.stdout.write('\n');

writeFileSync('data/raw/card-pages.json', JSON.stringify({
  tagForce: Object.fromEntries([...tfPages].filter(([, v]) => v)),
  generic: Object.fromEntries([...genericPages].filter(([, v]) => v)),
}, null, 2));

const tfHits = [...tfPages.values()].filter(Boolean).length;
const genHits = [...genericPages.values()].filter(Boolean).length;
console.log(`card pages: ${tfHits} tag-force, ${genHits}/${genericTitles.length} generic fallbacks`);
const stillMissing = genericTitles.filter((t) => !genericPages.get(t));
if (stillMissing.length) {
  console.log(`  ${stillMissing.length} with no wiki page at all (will rely on YGOPRODeck):`);
  console.log('   ', stillMissing.slice(0, 12).join(', '), stillMissing.length > 12 ? '…' : '');
}
