// Attribute, Type and Level icons, downloaded once and re-hosted like the card art.
//
// Attributes use the standard printed-card symbols, which match the English
// cards this project shows. Types use the Tag Force 6 set — Yugipedia has no
// GX02 (Tag Force 1) type icons, and TF06 is the same series' artwork.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { getJSON, sleep } from './lib/api.mjs';

const UA = 'ygo-tag-force-card-list/0.1 (icon fetch; one-time)';
const DIR = 'public/img/icons';
mkdirSync(DIR, { recursive: true });

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const ATTRIBUTES = ['LIGHT', 'DARK', 'EARTH', 'WATER', 'FIRE', 'WIND'];
const RACES = [...new Set(
  JSON.parse(readFileSync('src/data/cards.json', 'utf8')).map((c) => c.race).filter(Boolean),
)].sort();

// Spell/Trap property symbols as printed on the card. The Tag Force GX02
// equivalents are not used for these: they draw the whole card frame as a
// coloured box with the symbol tucked in a corner, illegible at 16px.
// "Normal" has no printed symbol, so it falls back to its frame below.
const PROPERTIES = ['Continuous', 'Equip', 'Quick-Play', 'Field', 'Ritual', 'Counter'];

// Card frames, used wherever no property symbol applies: every monster, and
// Normal Spells and Traps. These match frameOf() in src/cardFrame.ts.
const FRAMES = ['Normal', 'Effect', 'Fusion', 'Ritual', 'Spell', 'Trap'];

const wanted = [
  ...ATTRIBUTES.map((a) => ({ file: `${a}.svg`, out: `attr-${slug(a)}.svg` })),
  ...RACES.map((r) => ({ file: `${r}-TF06.svg`, out: `type-${slug(r)}.svg` })),
  ...PROPERTIES.map((p) => ({ file: `${p}.svg`, out: `prop-${slug(p)}.svg` })),
  ...FRAMES.map((f) => ({ file: `${f}-frame-GX02.png`, out: `frame-${slug(f)}.png` })),
  { file: 'Level.png', out: 'level.png' },
];

// Resolve every wiki file title to a URL in one batch.
const urls = new Map();
for (let i = 0; i < wanted.length; i += 50) {
  const batch = wanted.slice(i, i + 50);
  const d = await getJSON('https://yugipedia.com/api.php?' + new URLSearchParams({
    action: 'query', titles: batch.map((w) => `File:${w.file}`).join('|'),
    prop: 'imageinfo', iiprop: 'url', format: 'json', formatversion: '2',
  }));
  const back = new Map();
  for (const n of d.query.normalized ?? []) back.set(n.to, n.from);
  for (const p of d.query.pages ?? []) {
    if (!p.imageinfo?.[0]) continue;
    urls.set((back.get(p.title) ?? p.title).replace(/^File:/, ''), p.imageinfo[0].url);
  }
}

let ok = 0; const failed = [];
for (const w of wanted) {
  const url = urls.get(w.file);
  if (!url) { failed.push(w.file); continue; }
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(`${DIR}/${w.out}`, Buffer.from(await res.arrayBuffer()));
    ok++;
    await sleep(120);
  } catch (err) { failed.push(`${w.file} (${err.message})`); }
}

console.log(`icons: ${ok}/${wanted.length} downloaded into ${DIR}`);
console.log(`  ${ATTRIBUTES.length} attributes, ${RACES.length} types, ` +
            `${PROPERTIES.length} Spell/Trap properties, ${FRAMES.length} frames, 1 level`);
if (failed.length) {
  console.warn(`  ! ${failed.length} failed:`);
  for (const f of failed) console.warn(`      ${f}`);
  process.exit(1);
}
