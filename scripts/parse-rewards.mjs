// Character reward cards, parsed from MagicMaster87's Deck Recipe Guide.
//
// Yugipedia documents that characters award cards at max trust or ten wins,
// but its "Victory bonus" page is a red link — this guide is the only
// structured source for which character gives what.
//
// Section 2.a lists, per character:
//   Character: #<n> <name>
//   Card: <card> | None | <a>; <b> | <a>, <b>
// followed by that character's deck recipes, which we ignore.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const SRC = 'data/manual/deck-recipe.txt';
if (!existsSync(SRC)) {
  console.error(`missing ${SRC} — drop the guide text there and re-run`);
  process.exit(1);
}

const lines = readFileSync(SRC, 'utf8').split('\n');
const start = lines.findIndex((l) => l.startsWith('**Character Recipes**'));
const end = lines.findIndex((l) => l.startsWith('**Download Recipes**'));
if (start === -1 || end === -1) throw new Error('could not locate section 2.a — guide format changed?');

// Scoping to section 2.a also skips the two template/EXAMPLE blocks in the intro.
const section = lines.slice(start, end);

const rewards = [];
for (let i = 0; i < section.length; i++) {
  const m = section[i].match(/^Character:\s*#?(\d+)?\s*(.+?)\s*$/);
  if (!m) continue;
  const [, num, name] = m;

  const cardLine = section.slice(i + 1, i + 4).find((l) => l.startsWith('Card:'));
  if (!cardLine) { console.warn(`  ! no Card: line for "${name}"`); continue; }

  const value = cardLine.slice(5).trim();
  const entry = { num: num ? Number(num) : null, name, cards: [] };

  // "None" is explicit; "Unknown" means the guide's author didn't know, which
  // is a gap in the source rather than a card, so both yield no reward.
  if (/^none$/i.test(value)) { rewards.push(entry); continue; }
  if (/^unknown$/i.test(value)) { rewards.push({ ...entry, unknown: true }); continue; }

  // Only two entries list more than one card (one ';', one ','), and one entry
  // is conditional on player gender: "A (girl form)/B (boy form)".
  entry.cards = value.split(/[;,/]/).map((part) => {
    const m = part.trim().match(/^(?:(\d+)x\s+)?(.+?)(?:\s*\(([^)]*)\))?$/);
    if (!m) return null;
    return { name: m[2].trim(), qty: m[1] ? Number(m[1]) : 1, condition: m[3] ?? null };
  }).filter((c) => c && c.name);

  rewards.push(entry);
}

writeFileSync('data/raw/rewards.json', JSON.stringify(rewards, null, 2));
const giving = rewards.filter((r) => r.cards.length);
console.log(`rewards: ${rewards.length} characters, ${giving.length} award a card, ` +
            `${rewards.length - giving.length} award none`);
console.log(`  ${giving.reduce((n, r) => n + r.cards.length, 0)} card entries`);
