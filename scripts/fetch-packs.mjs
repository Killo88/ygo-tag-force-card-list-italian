// Booster packs: the index page gives names + unlock conditions, and each pack
// page gives its contents (with per-pack rarity) and infobox metadata.
import { writeFileSync } from 'node:fs';
import { fetchPageWikitext, fetchManyWikitext } from './lib/api.mjs';
import { findTemplate, parseTemplateParams, parseSemicolonRows, clean } from './lib/wikitext.mjs';
import { stripSuffix } from './lib/normalize.mjs';

const INDEX = 'Yu-Gi-Oh! GX Tag Force: Booster Packs';

// "* ''[[Target|Display]]'': condition."  — Target may carry a disambiguator.
const ENTRY = /^\*\s*''\[\[([^\]|]+)(?:\|([^\]]+))?\]\]''\s*:\s*(.+?)\s*$/gm;

const indexText = await fetchPageWikitext(INDEX);
if (!indexText) throw new Error(`Could not fetch "${INDEX}"`);

const entries = [...indexText.matchAll(ENTRY)].map(([, target, display, condition]) => ({
  page: target.trim(),
  name: clean(display ?? stripSuffix(target)),
  unlock: clean(condition).replace(/\.$/, ''),
}));
if (!entries.length) throw new Error('Pack index parse produced 0 rows — page format changed?');
console.log(`pack index: ${entries.length} packs`);

const pages = await fetchManyWikitext(entries.map((e) => e.page), {
  onProgress: (d, t) => process.stdout.write(`\r  fetching pack pages ${d}/${t}`),
});
process.stdout.write('\n');

const packs = entries.map((entry) => {
  const wikitext = pages.get(entry.page);
  if (!wikitext) { console.warn(`  ! missing pack page: ${entry.page}`); return { ...entry, cards: [] }; }

  const info = parseTemplateParams(findTemplate(wikitext, 'Infobox set') ?? '');
  const listBody = findTemplate(wikitext, 'Video game set list');
  const cards = parseSemicolonRows(parseTemplateParams(listBody ?? '').cards)
    .map(([name, rarity]) => ({ name: stripSuffix(name), rarity: rarity || null }));

  // Cost/availability live in the page prose, not the infobox.
  const cost = wikitext.match(/costs?\s+([\d,]+)\s*(?:\[\[Duelist Points\|)?DP/i);

  // Compilation packs have no set list; their contents are described in prose
  // as a union of other packs. Capture the referenced pack names for a second pass.
  const compiles = wikitext.match(/(?:pack contains|contains) all(?: the| cards from)?[^.]*\./i);
  const refs = cards.length || !compiles ? [] : [...compiles[0].matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)]
    .map((m) => stripSuffix(clean(m[2] ?? m[1])));

  return {
    ...entry,
    size: info.size ? Number(info.size) : null,
    // Read the cover filename from the infobox rather than deriving it from the
    // pack name: at least one pack's page title differs in case from its link.
    image: info.image ? clean(info.image) : null,
    coverCard: info.cover_card ? clean(info.cover_card) : null,
    cost: cost ? Number(cost[1].replace(/,/g, '')) : null,
    cards,
    derivedFrom: refs.length ? refs : null,
    derivedNote: cards.length ? null : clean(compiles?.[0] ?? '') || null,
  };
});

// Second pass: expand compilation packs now that every source pack is parsed.
const byName = new Map(packs.map((p) => [p.name, p]));
const literal = packs.filter((p) => p.cards.length);
const dedupe = (list) => {
  const seen = new Map();
  for (const c of list) if (!seen.has(c.name)) seen.set(c.name, c);
  return [...seen.values()];
};

for (const pack of packs) {
  if (pack.cards.length) continue;
  const note = pack.derivedNote ?? '';

  if (pack.derivedFrom?.some((r) => byName.get(r)?.cards.length)) {
    // "contains all cards from <pack>, <pack> and <pack>"
    pack.cards = dedupe(pack.derivedFrom.flatMap((r) => byName.get(r)?.cards ?? []));
  } else if (/\brare\b/i.test(note)) {
    // "contains all the regular Rare cards from all other packs"
    pack.cards = dedupe(literal.flatMap((p) => p.cards).filter((c) => c.rarity === 'Rare'));
    pack.derivedFrom = literal.map((p) => p.name);
  } else if (/all other packs|all cards from all/i.test(note)) {
    pack.cards = dedupe(literal.flatMap((p) => p.cards));
    pack.derivedFrom = literal.map((p) => p.name);
  }
  if (pack.cards.length) console.log(`  derived ${pack.name}: ${pack.cards.length} cards`);
}

writeFileSync('data/raw/packs.json', JSON.stringify(packs, null, 2));

const bad = packs.filter((p) => p.size != null && p.size !== p.cards.length);
console.log(`packs: ${packs.length}, ${packs.reduce((n, p) => n + p.cards.length, 0)} total entries`);
if (bad.length) {
  console.warn(`  ! ${bad.length} pack(s) whose contents disagree with infobox size:`);
  for (const p of bad) console.warn(`      ${p.name}: infobox says ${p.size}, parsed ${p.cards.length}`);
}
