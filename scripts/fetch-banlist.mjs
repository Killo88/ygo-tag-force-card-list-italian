// Both in-game Forbidden/Limited lists.
import { writeFileSync } from 'node:fs';
import { fetchPageWikitext } from './lib/api.mjs';
import { findTemplate, parseTemplateParams, parseSemicolonRows } from './lib/wikitext.mjs';
import { stripSuffix } from './lib/normalize.mjs';

const LISTS = {
  default: 'Default Settings Lists',
  gameOriginal: 'Game Original Lists (Tag Force 1)',
};

const out = {};
for (const [key, page] of Object.entries(LISTS)) {
  const wikitext = await fetchPageWikitext(page);
  if (!wikitext) { console.warn(`  ! could not fetch "${page}"`); out[key] = []; continue; }
  const body = findTemplate(wikitext, 'Limitation status list');
  const rows = parseSemicolonRows(parseTemplateParams(body ?? '').cards);
  out[key] = rows.map(([name, status]) => ({ name: stripSuffix(name), status }));
  console.log(`banlist ${key}: ${out[key].length} entries`);
}

writeFileSync('data/raw/banlists.json', JSON.stringify(out, null, 2));
