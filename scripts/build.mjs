// Join every raw source into the two JSON files the app consumes.
// Fails loudly on any integrity problem rather than shipping a lossy dataset.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { findTemplate, parseTemplateParams, parseBulletList, clean } from './lib/wikitext.mjs';
import { normName } from './lib/normalize.mjs';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const gallery = read('data/raw/gallery.json');
const { tagForce, generic } = read('data/raw/card-pages.json');
const packs = read('data/raw/packs.json');
const bonus = read('data/raw/bonus.json');
const banlists = read('data/raw/banlists.json');
const rewards = existsSync('data/raw/rewards.json') ? read('data/raw/rewards.json') : [];
const overrides = existsSync('data/overrides.json') ? read('data/overrides.json') : {};
const pageOverrides = overrides.pageOverrides ?? {};
const nameAliases = overrides.nameAliases ?? {};

/** Canonical comparison key for a card name, after applying known alias fixes. */
const key = (name) => normName(nameAliases[name] ?? name);

const problems = [];
const EXPECTED_PLAYABLE = 2451;

// ---------------------------------------------------------------- card facts
/** Read one card's stats from whichever wiki template we have for it. */
function parseCard(wikitext) {
  const body = findTemplate(wikitext, 'Tag Force 1 card') ?? findTemplate(wikitext, 'CardTable2');
  if (!body) return null;
  const p = parseTemplateParams(body);

  const declared = clean(p.card_type);
  const cardType = /spell/i.test(declared) ? 'Spell' : /trap/i.test(declared) ? 'Trap' : 'Monster';

  const card = {
    cardType,
    text: clean(p.lore ?? p.text) || null,
    password: p.password ? clean(p.password) : null,
    genres: parseBulletList(p.genres),
    rarity: clean(p.rarity) || null,
  };

  if (cardType === 'Monster') {
    // "Zombie / Normal" or "Spellcaster / Fusion / Effect"; a lone type means Normal.
    const segs = clean(p.types).split('/').map((s) => s.trim()).filter(Boolean);
    card.race = segs[0] ?? null;
    card.monsterTypes = segs.length > 1 ? segs.slice(1) : ['Normal'];
    card.attribute = clean(p.attribute) || null;
    card.level = p.level ? Number(clean(p.level)) : null;
    const num = (v) => { const c = clean(v); return c === '?' || c === 'X' ? -1 : c === '' ? null : Number(c); };
    card.atk = num(p.atk);
    card.def = num(p.def);
  } else {
    card.spellTrapType = clean(p.property) || 'Normal';
  }
  return card;
}

// ------------------------------------------------------------------- lookups
const sourcesByCard = new Map();
const addSource = (name, source) => {
  const k = key(name);
  if (!sourcesByCard.has(k)) sourcesByCard.set(k, []);
  sourcesByCard.get(k).push(source);
};
for (const pack of packs) {
  for (const c of pack.cards) addSource(c.name, { type: 'pack', name: pack.name, rarity: c.rarity, unlock: pack.unlock });
}
for (const src of bonus) {
  for (const c of src.cards) addSource(c.name, { type: 'bonus', name: src.label, detail: c.note ?? src.detail });
}
// Character rewards: given at maximum trust, or after ten wins against them.
for (const r of rewards) {
  const who = r.num ? `#${r.num} ${r.name}` : r.name;
  for (const c of r.cards) {
    addSource(c.name, {
      type: 'bonus',
      name: `Reward from ${r.name}`,
      detail: [`Awarded by ${who} at best relation, or after ten wins`,
               c.condition ? `player is ${c.condition.replace(/ form$/, '')}` : null,
               c.qty > 1 ? `${c.qty} copies` : null].filter(Boolean).join(' · '),
    });
  }
}

const banByName = new Map();
for (const [list, entries] of Object.entries(banlists)) {
  for (const e of entries) {
    const k = key(e.name);
    if (!banByName.has(k)) banByName.set(k, {});
    banByName.get(k)[list] = e.status;
  }
}

// --------------------------------------------------------------------- build
const seen = new Map();
for (const entry of gallery) {
  // Only Monster Tokens duplicate across gallery rows (separate alt-art numbers).
  if (seen.has(entry.name)) { seen.get(entry.name).altIds.push(entry.id); continue; }

  const bare = entry.page.replace(/\s*\(Tag Force 1\)$/, '');
  const wikitext = tagForce[entry.page] ?? generic[pageOverrides[bare] ?? bare];
  if (!wikitext) { problems.push(`no wikitext for ${entry.name}`); continue; }

  const parsed = parseCard(wikitext);
  if (!parsed) { problems.push(`no card template on page for ${entry.name}`); continue; }

  const ban = banByName.get(key(entry.name)) ?? {};
  const sources = sourcesByCard.get(key(entry.name)) ?? [];

  // Rarity is a property of the card, not of a pack: no card in this game has a
  // different rarity in different packs. The card page only records it for
  // about a third of cards, so prefer the pack listings, which cover every card
  // obtainable from one.
  const packRarity = sources.find((s) => s.type === 'pack' && s.rarity)?.rarity ?? null;

  seen.set(entry.name, {
    id: entry.id,
    altIds: [],
    name: entry.name,
    wikiPage: entry.page,
    // Outbound link target. The "(Tag Force 1)" page exists for only 988 of the
    // 2451 cards, so linking to it 404s for the rest; the card's general page
    // always exists and carries more anyway.
    wikiLink: pageOverrides[bare] ?? bare,
    hasGamePage: Boolean(tagForce[entry.page]),
    ...parsed,
    rarity: packRarity ?? parsed.rarity,
    isToken: / Token$/.test(entry.name),
    gameOriginal: parsed.genres.includes('Game Original'),
    sources,
    banStatus: ban.default ?? 'Unlimited',
    banStatusGameOriginal: ban.gameOriginal ?? 'Unlimited',
  });
}

const all = [...seen.values()].sort((a, b) => a.id - b.id);
const playable = all.filter((c) => !c.isToken);

// ----------------------------------------------------------------- integrity
const check = (cond, msg) => { if (!cond) problems.push(msg); };

check(playable.length === EXPECTED_PLAYABLE,
  `expected ${EXPECTED_PLAYABLE} playable cards, got ${playable.length}`);

for (const c of playable) {
  if (!c.cardType) problems.push(`${c.name}: missing cardType`);
  if (c.cardType === 'Monster') {
    for (const f of ['attribute', 'race', 'level', 'atk', 'def']) {
      if (c[f] == null) problems.push(`${c.name}: monster missing ${f}`);
    }
  }
}

const known = new Set(all.map((c) => key(c.name)));
for (const r of rewards) {
  for (const c of r.cards) {
    if (!known.has(key(c.name))) problems.push(`character reward for "${r.name}" names unknown card "${c.name}"`);
  }
}
for (const pack of packs) {
  for (const c of pack.cards) {
    if (!known.has(key(c.name))) problems.push(`pack "${pack.name}" lists unknown card "${c.name}"`);
  }
}
for (const [list, entries] of Object.entries(banlists)) {
  for (const e of entries) {
    if (!known.has(key(e.name))) problems.push(`banlist "${list}" lists unknown card "${e.name}"`);
  }
}

const unobtainable = playable.filter((c) => !c.sources.length);

// A card-level rarity is only meaningful because rarity never varies by pack.
for (const c of playable) {
  const seen = new Set(c.sources.filter((s) => s.type === 'pack' && s.rarity).map((s) => s.rarity));
  if (seen.size > 1) problems.push(`${c.name}: rarity differs between packs (${[...seen].join(', ')})`);
}

// -------------------------------------------------------------------- output
writeFileSync('src/data/cards.json', JSON.stringify(playable));
// Slug must match scripts/fetch-images.mjs so the app can find the cover art.
const packSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
writeFileSync('src/data/packs.json', JSON.stringify(
  packs.map(({ cards, derivedNote, image, ...rest }) => ({
    ...rest, count: cards.length, slug: packSlug(rest.name),
  }))));

console.log(`\n${playable.length} playable cards  (+${all.length - playable.length} tokens excluded)`);
console.log(`  ${playable.filter((c) => c.hasGamePage).length} from Tag Force 1 pages, ` +
            `${playable.filter((c) => !c.hasGamePage).length} from generic wiki pages`);
console.log(`  ${playable.filter((c) => c.gameOriginal).length} Game Original`);
console.log(`  ${playable.filter((c) => c.rarity).length} with a rarity, ` +
            `${playable.filter((c) => !c.rarity).length} without (not sold in packs)`);
console.log(`  ${playable.filter((c) => c.banStatus !== 'Unlimited').length} on the default ban list`);
console.log(`  ${playable.length - unobtainable.length} with a known source, ${unobtainable.length} without`);
const rewarded = playable.filter((c) => c.sources.some((s) => s.name.startsWith('Reward from')));
console.log(`  ${rewarded.length} obtainable as a character reward (${rewards.filter((r) => r.cards.length).length} characters give cards)`);

if (unobtainable.length) {
  console.log(`\n  cards with no known source (${unobtainable.length}):`);
  for (const c of unobtainable.slice(0, 15)) console.log(`      #${c.id} ${c.name}`);
  if (unobtainable.length > 15) console.log(`      … and ${unobtainable.length - 15} more`);
}

if (problems.length) {
  console.error(`\nFAILED — ${problems.length} integrity problem(s):`);
  for (const p of problems.slice(0, 40)) console.error(`  - ${p}`);
  if (problems.length > 40) console.error(`  … and ${problems.length - 40} more`);
  process.exit(1);
}
console.log('\nAll integrity checks passed.');
