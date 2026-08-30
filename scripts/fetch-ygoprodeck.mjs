// Bulk YGOPRODeck dump, narrowed to the cards this game actually contains.
//
// It supplies archetype only — stats and text come from Yugipedia. Images are
// deliberately NOT hotlinked: their API guide forbids it and blacklists offenders.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { getJSON } from './lib/api.mjs';
import { normName } from './lib/normalize.mjs';

const data = await getJSON('https://db.ygoprodeck.com/api/v7/cardinfo.php');

// Keep only cards in the Tag Force pool (plus alias targets), so the cached
// artefact stays a few hundred KB instead of shipping the whole 14k-card dump.
let wanted = null;
if (existsSync('data/raw/gallery.json')) {
  const gallery = JSON.parse(readFileSync('data/raw/gallery.json', 'utf8'));
  const aliases = existsSync('data/overrides.json')
    ? JSON.parse(readFileSync('data/overrides.json', 'utf8')).ygoprodeckAliases ?? {}
    : {};
  wanted = new Set([
    ...gallery.map((c) => normName(c.name)),
    ...Object.values(aliases).map(normName),
  ]);
}

const slim = data.data
  .filter((c) => !wanted || wanted.has(normName(c.name)))
  .map((c) => ({ id: c.id, name: c.name, archetype: c.archetype ?? null }));

writeFileSync('data/raw/ygoprodeck.json', JSON.stringify(slim, null, 1));
console.log(`ygoprodeck: kept ${slim.length} of ${data.data.length} cards` +
            `${wanted ? ' (filtered to the Tag Force pool)' : ''}`);
