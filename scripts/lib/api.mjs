// Thin MediaWiki / HTTP helpers.
// Yugipedia returns 403 without a descriptive User-Agent, so every request sets one.

// Every script that reaches Yugipedia imports this module, and nothing else
// does — build.mjs works purely from the committed data/raw/. So one check here
// covers the whole network surface: fetching is opt-in per command, which makes
// an accidental re-scrape (and any risk of being rate-limited or blocked)
// impossible to trigger by running the wrong npm script.
if (process.env.ALLOW_NETWORK !== '1') {
  console.error(`
  This script fetches from the network, which is off by default.

  You almost certainly do not need it: data/raw/ is committed, so
  \`npm run data:build\` rebuilds the dataset offline, integrity checks
  and all. Only re-fetch when the upstream wiki has actually changed.

  To allow it for one command:
      ALLOW_NETWORK=1 npm run <script>
`);
  process.exit(1);
}

const UA = 'ygo-tag-force-card-list/0.1 (https://github.com/; contact via repo issues)';
const API = 'https://yugipedia.com/api.php';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, { retries = 4 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt >= retries) throw err;
      const backoff = 500 * 2 ** attempt;
      console.warn(`  retry ${attempt + 1}/${retries} after ${backoff}ms (${err.message})`);
      await sleep(backoff);
    }
  }
}

/** Wikitext of a single page, or null when the page does not exist. */
export async function fetchPageWikitext(title) {
  const url = `${API}?${new URLSearchParams({
    action: 'parse', page: title, prop: 'wikitext', format: 'json', formatversion: '2',
  })}`;
  const data = await getJSON(url);
  if (data.error) return null;
  return data.parse.wikitext;
}

/**
 * Wikitext for many pages, 50 per request (the MediaWiki limit for anonymous clients).
 * Returns Map<requestedTitle, wikitext|null>; null means the page does not exist.
 */
export async function fetchManyWikitext(titles, { onProgress } = {}) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    // No rvslots: this wiki runs a MediaWiki old enough that it rejects the
    // parameter and returns content directly on the revision.
    const url = `${API}?${new URLSearchParams({
      action: 'query', titles: batch.join('|'), prop: 'revisions',
      rvprop: 'content', redirects: '1', format: 'json', formatversion: '2',
    })}`;
    const data = await getJSON(url);
    const q = data.query ?? {};

    // A title may be rewritten twice (normalised, then followed as a redirect);
    // walk the chain back so results are keyed by what the caller asked for.
    const back = new Map();
    for (const n of q.normalized ?? []) back.set(n.to, n.from);
    for (const r of q.redirects ?? []) back.set(r.to, back.get(r.from) ?? r.from);
    const resolve = (t) => {
      let cur = t;
      for (let hops = 0; back.has(cur) && hops < 10; hops++) cur = back.get(cur);
      return cur;
    };

    for (const page of q.pages ?? []) {
      const rev = page.revisions?.[0];
      const content = page.missing ? null : rev?.content ?? rev?.slots?.main?.content ?? null;
      out.set(resolve(page.title), content);
    }
    for (const t of batch) if (!out.has(t)) out.set(t, null);

    onProgress?.(Math.min(i + 50, titles.length), titles.length);
    await sleep(300);
  }
  return out;
}

export { getJSON, sleep };
