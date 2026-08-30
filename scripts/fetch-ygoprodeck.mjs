// Bulk YGOPRODeck dump: supplies archetype, and backfills cards whose
// Yugipedia page is missing. Images are deliberately NOT hotlinked — their API
// guide forbids it and blacklists offenders.
import { writeFileSync } from 'node:fs';
import { getJSON } from './lib/api.mjs';

const data = await getJSON('https://db.ygoprodeck.com/api/v7/cardinfo.php');
const slim = data.data.map((c) => ({
  id: c.id, name: c.name, type: c.type, race: c.race, archetype: c.archetype ?? null,
  atk: c.atk ?? null, def: c.def ?? null, level: c.level ?? null,
  attribute: c.attribute ?? null, desc: c.desc,
}));
writeFileSync('data/raw/ygoprodeck.json', JSON.stringify(slim));
console.log(`ygoprodeck: ${slim.length} cards`);
