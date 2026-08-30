// The card spine. The gallery page is the only Yugipedia source that lists every
// Tag Force 1 card: the semantic `List of...` page silently caps at 500 rows.
import { writeFileSync } from 'node:fs';
import { fetchPageWikitext } from './lib/api.mjs';
import { clean } from './lib/wikitext.mjs';

const PAGE = 'Gallery of Yu-Gi-Oh! GX Tag Force cards (English)';
const ROW = /^\s*(\S+\.png)\s*\|\s*<nowiki>#<\/nowiki>(\d+)<br\s*\/?>\s*"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]"/gm;

const wikitext = await fetchPageWikitext(PAGE);
if (!wikitext) throw new Error(`Could not fetch "${PAGE}"`);

const cards = [...wikitext.matchAll(ROW)].map(([, image, id, page, display]) => ({
  id: Number(id),
  name: clean(display ?? page).replace(/\s*\(Tag Force 1\)$/, ''),
  page: page.trim(),
  image: image.trim(),
}));

if (!cards.length) throw new Error('Gallery parse produced 0 rows — page format changed?');

writeFileSync('data/raw/gallery.json', JSON.stringify(cards, null, 2));
console.log(`gallery: ${cards.length} entries, ids #${cards[0].id}–#${cards.at(-1).id}`);
