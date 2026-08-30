// Download card and pack art from Yugipedia and re-host it locally.
//
// Deliberately NOT hotlinked: embedding a third party's image URLs makes them
// serve our traffic. Everything here is fetched once and committed.
//
// Card sources are screenshots of the in-game card info screen. The PSP UI is
// fixed-layout, so the card render always occupies the same *fraction* of the
// frame and can be cropped out. Most sources are at the PSP's native 480x272,
// but a few hundred are 3x supersampled (1440x816) and carry real extra detail,
// so the crop is computed proportionally rather than in fixed pixels, and the
// result is kept up to MAX_H tall.
//
// Requires `sips` and `cwebp` (both present on macOS with webp installed).
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { getJSON, sleep } from './lib/api.mjs';

const UA = 'ygo-tag-force-card-list/0.1 (image fetch; one-time, rate-limited)';
const QUALITY = Number(process.env.WEBP_QUALITY ?? 92);
const CARD_DIR = 'public/img/cards';
const PACK_DIR = 'public/img/packs';
const TMP = 'node_modules/.cache/ygo-img';
// Crop window as a fraction of the frame, measured from the 480x272 baseline
// (x 6, y 6, w 108, h 152). Applied proportionally so 1440x816 and 481x273
// sources crop to the same region.
const CROP = { x: 6 / 480, y: 6 / 272, w: 108 / 480, h: 152 / 272 };
// Displayed ~172px wide, so 2x native height is plenty; anything taller is
// downsampled rather than stored at full 456px.
const MAX_H = 304;

for (const d of [CARD_DIR, PACK_DIR, TMP]) mkdirSync(d, { recursive: true });

/** Resolve wiki file titles to direct URLs, 50 per request. */
async function resolveUrls(fileTitles) {
  const urls = new Map();
  for (let i = 0; i < fileTitles.length; i += 50) {
    const batch = fileTitles.slice(i, i + 50);
    const d = await getJSON('https://yugipedia.com/api.php?' + new URLSearchParams({
      action: 'query', titles: batch.map((f) => `File:${f}`).join('|'),
      prop: 'imageinfo', iiprop: 'url|size', format: 'json', formatversion: '2',
    }));
    const back = new Map();
    for (const n of d.query.normalized ?? []) back.set(n.to, n.from);
    for (const p of d.query.pages ?? []) {
      if (!p.imageinfo?.[0]) continue;
      const asked = (back.get(p.title) ?? p.title).replace(/^File:/, '');
      const { url, width, height } = p.imageinfo[0];
      urls.set(asked, { url, width, height });
    }
    process.stdout.write(`\r  resolving ${Math.min(i + 50, fileTitles.length)}/${fileTitles.length}`);
    await sleep(250);
  }
  process.stdout.write('\n');
  return urls;
}

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

/** Download -> proportional crop -> size cap -> WebP. Resumable. */
async function process_(info, outPath, { crop }) {
  if (existsSync(outPath) && statSync(outPath).size > 0) return 'skip';
  const raw = `${TMP}/raw.png`;
  await download(info.url, raw);
  let src = raw;
  if (crop) {
    const { width: W, height: H } = info;
    if (!W || !H) throw new Error('no source dimensions');
    const box = {
      x: Math.round(crop.x * W), y: Math.round(crop.y * H),
      w: Math.round(crop.w * W), h: Math.round(crop.h * H),
    };
    src = `${TMP}/crop.png`;
    execFileSync('sips', ['--cropOffset', String(box.y), String(box.x),
      '--cropToHeightWidth', String(box.h), String(box.w), raw, '--out', src],
      { stdio: 'ignore' });
    if (box.h > MAX_H) {
      execFileSync('sips', ['--resampleHeight', String(MAX_H), src, '--out', src], { stdio: 'ignore' });
    }
  }
  execFileSync('cwebp', ['-quiet', '-q', String(QUALITY), src, '-o', outPath]);
  return 'ok';
}

async function run(label, items, dir, { crop }) {
  console.log(`\n${label}: ${items.length} images (WebP q${QUALITY}${crop ? ', cropped' : ''})`);
  const urls = await resolveUrls(items.map((i) => i.file));
  let ok = 0, skipped = 0, failed = [];
  for (const [n, item] of items.entries()) {
    const info = urls.get(item.file);
    const out = `${dir}/${item.slug}.webp`;
    if (!info) { failed.push(`${item.slug} (no wiki file)`); continue; }
    try {
      const r = await process_(info, out, { crop });
      r === 'skip' ? skipped++ : (ok++, await sleep(120));
    } catch (err) { failed.push(`${item.slug} (${err.message})`); }
    if (n % 25 === 0 || n === items.length - 1) {
      process.stdout.write(`\r  ${n + 1}/${items.length}  new ${ok}  cached ${skipped}  failed ${failed.length}`);
    }
  }
  process.stdout.write('\n');
  if (failed.length) {
    console.warn(`  ! ${failed.length} failed:`);
    for (const f of failed.slice(0, 10)) console.warn(`      ${f}`);
  }
  return { ok, skipped, failed: failed.length };
}

// Cards are keyed by internal id; pack slugs are derived from the pack name.
const gallery = JSON.parse(readFileSync('data/raw/gallery.json', 'utf8'));
const cards = JSON.parse(readFileSync('src/data/cards.json', 'utf8'));
const keep = new Set(cards.map((c) => c.id));
const cardItems = gallery
  .filter((g) => keep.has(g.id))
  .map((g) => ({ file: g.image, slug: String(g.id) }));

export const packSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const packItems = JSON.parse(readFileSync('data/raw/packs.json', 'utf8'))
  .filter((p) => p.image)
  .map((p) => ({ file: p.image, slug: packSlug(p.name) }));

const c = await run('cards', cardItems, CARD_DIR, { crop: CROP });
const p = await run('packs', packItems, PACK_DIR, { crop: null });
rmSync(TMP, { recursive: true, force: true });

const du = (d) => execFileSync('du', ['-sh', d]).toString().split('\t')[0].trim();
console.log(`\ncards: ${c.ok} new, ${c.skipped} cached, ${c.failed} failed  (${du(CARD_DIR)})`);
console.log(`packs: ${p.ok} new, ${p.skipped} cached, ${p.failed} failed  (${du(PACK_DIR)})`);
