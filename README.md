# Yu-Gi-Oh! GX Tag Force — Card List

A searchable, filterable database of every card in **Yu-Gi-Oh! GX Tag Force** (PSP, 2006),
including **how to obtain each one** — which booster pack, at what rarity, and what unlocks
that pack.

The game's card pool is documented across dozens of separate wiki pages, and Yugipedia's own
`List of ... Tag Force cards` page is incomplete (its semantic query silently caps at 500 rows).
This project scrapes the authoritative sources once, reconciles them, and ships the result as a
static site.

## Dataset

**2,451 playable cards** (Monster Tokens excluded), reconciling exactly with the documented
figures: 2,473 cards − 22 Monster Tokens = 2,451, of which 20 are anime-only "Game Original" cards.

| | |
|---|---|
| Cards | 2,451 |
| Booster packs | 48 |
| Cards with a known source | 2,451 (100%) |
| On the default ban list | 83 |
| Game Original cards | 20 |

### Sources

| Data | Source |
|---|---|
| Card list + in-game internal IDs | Yugipedia `Gallery of Yu-Gi-Oh! GX Tag Force cards (English)` |
| Card stats and in-game text | `<Name> (Tag Force 1)` pages (988), falling back to the generic card page (1,463) |
| Packs, contents, rarity, unlocks | The 48 individual Booster Pack pages |
| Non-pack sources | Initial Deck, tutorial rewards, Card Converter, Plain Sandwich, story completion, Konami downloads |
| Ban lists | `Default Settings Lists` (default) and `Game Original Lists (Tag Force 1)` (alternate) |
| Archetypes | YGOPRODeck bulk API |

Card text is taken from the **in-game 2006 wording** wherever a Tag Force 1 page exists, rather
than modern errata, since the point is to play *this* game.

> **Images.** The app links out to Yugipedia/YGOPRODeck rather than embedding art. YGOPRODeck's
> API guide explicitly forbids hotlinking their images and blacklists offenders. Adding images
> would mean downloading and re-hosting them.

## Usage

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle in dist/
```

The dataset is committed, so the app needs no network access and the scrape is not part of the
build. To refresh it from Yugipedia:

```bash
npm run data:all   # fetch everything, then rebuild src/data/*.json
```

Individual stages: `data:gallery`, `data:cards`, `data:packs`, `data:bonus`, `data:banlist`,
`data:ygopro`, then `data:build`.

## How the pipeline works

Each fetch stage caches raw wikitext to `data/raw/` (committed), so re-runs are cheap and any
upstream wiki change shows up as a reviewable diff. `scripts/build.mjs` joins the stages on a
normalised card name and **fails the build** on any integrity problem:

- playable card count ≠ 2,451
- a monster missing attribute, type, level, ATK or DEF
- a pack whose parsed contents disagree with its infobox `size`
- a pack or ban-list entry naming a card that isn't in the card list

`data/overrides.json` holds the small set of hand-maintained corrections — card names that
collide with Booster Pack names, and legacy 2006 spellings — each with a comment explaining why.

### Compilation packs

Four packs have no card list of their own; their contents are defined in prose as a union of
other packs (e.g. *Symbol 50* = every Duel-Level-unlocked pack). The build resolves these in a
second pass, and the derived totals match the wiki's own counts exactly (317, 466, 500).

## Layout

```
scripts/        data pipeline (Node, no runtime dependencies)
  lib/          wikitext template parser + name normalisation
data/raw/       cached scrape output
data/overrides.json
src/            React app
  data/         generated cards.json + packs.json
```
