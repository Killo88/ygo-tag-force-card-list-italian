// Non-pack card sources: starting deck, tutorial rewards, card converter,
// sandwiches, story completion, and Konami downloads.
import { writeFileSync } from 'node:fs';
import { fetchManyWikitext } from './lib/api.mjs';
import { findTemplate, parseTemplateParams, parseSemicolonRows, clean } from './lib/wikitext.mjs';
import { stripSuffix } from './lib/normalize.mjs';

const SOURCES = [
  { key: 'initial-deck',   page: 'Initial Deck (Tag Force 1)',        label: 'Initial Deck', detail: 'Starting 42-card Deck' },
  { key: 'tutorial-tue',   page: 'Tuesday tutorial reward',           label: 'Tutorial reward', detail: 'Tuesday tutorial' },
  { key: 'tutorial-wed',   page: 'Wednesday tutorial reward',         label: 'Tutorial reward', detail: 'Wednesday tutorial' },
  { key: 'tutorial-thu',   page: 'Thursday tutorial reward',          label: 'Tutorial reward', detail: 'Thursday tutorial' },
  { key: 'tutorial-fri',   page: 'Friday tutorial reward',            label: 'Tutorial reward', detail: 'Friday tutorial' },
  { key: 'tutorial-sat',   page: 'Saturday tutorial reward',          label: 'Tutorial reward', detail: 'Saturday tutorial' },
  { key: 'sandwich',       page: 'Plain sandwich hidden cards',       label: 'Plain Sandwich', detail: 'Hidden card from a Plain Sandwich at the shop' },
  { key: 'completion',     page: 'Game completion bonus (Tag Force 1)', label: 'Story completion', detail: 'Awarded each time Part 3 is finished' },
  { key: 'download',       page: 'Downloadable cards (Tag Force 1)',  label: 'Konami download', detail: 'Distributed by Konami' },
  { key: 'converter',      page: 'Card converter (Tag Force 1)',      label: 'Card Converter', detail: 'SAL lab card conversion machine' },
];

const pages = await fetchManyWikitext(SOURCES.map((s) => s.page));
const out = [];

for (const src of SOURCES) {
  const wikitext = pages.get(src.page);
  if (!wikitext) { console.warn(`  ! missing: ${src.page}`); continue; }

  let cards = [];
  if (src.key === 'converter') {
    // "; <n>" starts a group, "': <Card>" lists its members.
    const body = parseTemplateParams(findTemplate(wikitext, 'Card converter list') ?? '').cards ?? '';
    let group = null;
    for (const raw of body.split('\n')) {
      const line = raw.trim();
      if (line.startsWith(';')) group = clean(line.slice(1));
      else if (line.startsWith(':') && group) {
        cards.push({ name: stripSuffix(clean(line.slice(1))), note: `Insert ${group} cards` });
      }
    }
  } else {
    const body = parseTemplateParams(findTemplate(wikitext, 'Video game set list') ?? '').cards;
    cards = parseSemicolonRows(body).map(([name, rarity]) => ({
      name: stripSuffix(name), note: rarity || null,
    }));
  }

  out.push({ ...src, cards });
  console.log(`  ${src.label} (${src.key}): ${cards.length} cards`);
}

writeFileSync('data/raw/bonus.json', JSON.stringify(out, null, 2));
const distinct = new Set(out.flatMap((s) => s.cards.map((c) => c.name)));
console.log(`bonus: ${out.length} sources, ${distinct.size} distinct cards`);
