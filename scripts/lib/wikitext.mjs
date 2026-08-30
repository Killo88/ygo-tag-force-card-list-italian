// Minimal wikitext helpers: enough to read the handful of templates this project uses.

/**
 * Find the body of the first {{Name ...}} template, brace-balanced so nested
 * templates (e.g. {{Ruby|..}} inside a description) don't truncate the match.
 * Returns the inner text without the surrounding braces, or null.
 */
export function findTemplate(text, name) {
  const re = new RegExp(`\\{\\{\\s*${name}\\b`, 'i');
  const start = text.search(re);
  if (start === -1) return null;

  let depth = 0;
  for (let i = start; i < text.length - 1; i++) {
    const pair = text.slice(i, i + 2);
    if (pair === '{{') { depth++; i++; continue; }
    if (pair === '}}') {
      depth--; i++;
      if (depth === 0) return text.slice(start + 2, i - 1);
    }
  }
  return null;
}

/**
 * Split a template body into { key: value } on top-level pipes only, so pipes
 * inside [[links|like this]] or nested {{templates}} are left alone.
 */
export function parseTemplateParams(body) {
  const params = {};
  let depth = 0, link = 0, buf = '';
  const flush = () => {
    const eq = buf.indexOf('=');
    if (eq !== -1) params[buf.slice(0, eq).trim()] = buf.slice(eq + 1).trim();
    buf = '';
  };
  for (let i = 0; i < body.length; i++) {
    const pair = body.slice(i, i + 2);
    if (pair === '{{') { depth++; buf += pair; i++; continue; }
    if (pair === '}}') { depth--; buf += pair; i++; continue; }
    if (pair === '[[') { link++; buf += pair; i++; continue; }
    if (pair === ']]') { link--; buf += pair; i++; continue; }
    if (body[i] === '|' && depth === 0 && link === 0) { flush(); continue; }
    buf += body[i];
  }
  flush();
  return params;
}

/** Strip wiki markup down to display text. */
export function clean(s) {
  if (s == null) return '';
  return String(s)
    .replace(/<!--[\s\S]*?-->/g, '')
    // {{#explode: Continuous Trap Card | " "}} yields the first space-delimited
    // part; a couple of card pages set card_type/property this way.
    .replace(/\{\{\s*#explode:\s*([^|}]*)\|[^}]*\}\}/gi, (_, t) => t.trim().split(/\s+/)[0] ?? '')
    .replace(/<nowiki>([\s\S]*?)<\/nowiki>/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{Ruby\|([^|}]*)\|[^}]*\}\}/gi, '$1')
    .replace(/\{\{\s*key press\s*\|\s*([^}|]*?)\s*\}\}/gi, '$1 ') // Konami Code in a pack unlock
    .replace(/\{\{\s*Hover\s*\|\s*([^}|]*?)\s*\|[^}]*\}\}/gi, '$1') // footnote marker + tooltip
    .replace(/\{\{[^{}]*\}\}/g, '')              // safety net: drop any other bare template
    .replace(/\s+([,.;:!?])/g, '$1')             // tidy space introduced before punctuation
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1') // [[target|display]] -> display
    .replace(/\[\[([^\]]*)\]\]/g, '$1')          // [[target]]         -> target
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parse a "* item" bullet list into an array of cleaned strings. */
export function parseBulletList(s) {
  if (!s) return [];
  return s.split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('*'))
    .map((l) => clean(l.replace(/^\*+\s*/, '')))
    .filter(Boolean);
}

/**
 * Parse newline-delimited "Name; Field2; Field3" rows used by
 * {{Video game set list}} and {{Limitation status list}}.
 */
export function parseSemicolonRows(s) {
  if (!s) return [];
  return s.split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('!') && !l.startsWith('//'))
    .map((l) => l.split(';').map((p) => clean(p)))
    .filter((parts) => parts[0]);
}
