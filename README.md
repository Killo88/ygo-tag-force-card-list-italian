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
| Character rewards | MagicMaster87's Deck Recipe Guide (`data/manual/deck-recipe.txt`) |
| Ban lists | `Default Settings Lists` (default) and `Game Original Lists (Tag Force 1)` (alternate) |
| Card and pack art | Yugipedia in-game screenshots, cropped and re-hosted locally |
| Attribute / Type / Level icons | Yugipedia, re-hosted locally (`npm run data:icons`) |

Card text is taken from the **in-game 2006 wording** wherever a Tag Force 1 page exists, rather
than modern errata, since the point is to play *this* game.

### Images

Card art is cropped from Yugipedia's **in-game PSP screenshots**, so it shows the card as the
game renders it rather than a modern TCG scan. Pack covers come from each pack's infobox.
All 2,451 cards and 48 packs are covered, at 28 MB total (WebP q92).

Everything is downloaded once and committed — **nothing is hotlinked**. Hotlinking makes a third
party serve your visitors' traffic; YGOPRODeck's API guide forbids it outright and blacklists
offenders. The site therefore makes no third-party image requests at runtime.

The crop is computed as a *fraction* of the frame rather than in fixed pixels. Most sources are
the PSP's native 480x272, but 134 are 3x supersampled (1440x816) and carry genuine extra detail,
plus a few at 481x273, 1436x816 and 960x544 — a fixed-pixel crop silently slices the wrong region
on those. Output is capped at 304px tall.

Attribute, Type, Spell/Trap property and Level icons come from `npm run data:icons` (33 files, 860KB). Attributes use
the standard printed-card symbols, matching the English cards shown here; Types use the Tag Force 6
set, since Yugipedia has no Tag Force 1 type icons. Spell/Trap properties use the printed-card
symbols: the Tag Force GX02 equivalents draw the whole card frame as a coloured box with the symbol
tucked in a corner, which is illegible at 16px. ATK and DEF have no printed symbol, so those two
are drawn inline as SVG.

Refresh card and pack art with `npm run data:images` (resumable; skips anything already on disk). Requires `sips`
and `cwebp`.

## Credits

Card and pack art from [Yugipedia](https://yugipedia.com). Favicon by **ALGAE**, via
[SteamGridDB](https://www.steamgriddb.com/icon/24188). Card art is Konami's; this is a
non-commercial fan reference tool.

## Usage

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle in dist/
```

The dataset is committed, so the app needs no network access and the scrape is not part of the
build. **Nothing in this repo reaches the network unless you explicitly opt in.**

```bash
npm run data:build     # rebuild src/data/*.json from committed data/raw/ — fully offline
npm run data:all       # same thing
npm run data:refetch   # re-scrape Yugipedia, then rebuild — the only online path
```

Every script that reaches Yugipedia imports `scripts/lib/api.mjs`, which refuses to run without
`ALLOW_NETWORK=1`. `build.mjs` does not import it, so rebuilding — integrity checks included —
works offline from `data/raw/`. Re-fetch only when the upstream wiki has actually changed; the
site itself makes no external requests at runtime, and the card and pack art is re-hosted rather
than hotlinked.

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

### Character rewards

Yugipedia records *that* characters award cards at best relation or after ten wins, but its
"Victory bonus" page is a red link — the per-character mapping isn't there. `scripts/parse-rewards.mjs`
reads it instead from MagicMaster87's Deck Recipe Guide, kept at `data/manual/deck-recipe.txt`.

109 characters, 57 of whom award a card, 60 card entries — every one validated against the card
list, and the build fails if any name doesn't resolve. Two quirks are handled explicitly: Blair's
reward depends on player gender (`Maiden in Love` / `Muka Muka`), and the guide marks two
characters' rewards as "Unknown", which is a gap in the source rather than a card.

### Why there is no archetype field

An earlier version carried an `archetype` per card, sourced from YGOPRODeck. Sampling 123 cards
against Yugipedia's own `Archseries` property showed it was **wrong or incomplete on ~25% of
cards** — and misleading rather than merely sparse: *Toon Alligator* came back as `Alligator`
rather than `Toon`, and *Guardian Angel Joan* as `Fairy`, which is a Type, not an archetype.

Yugipedia's property is no cleaner for this purpose: it mixes real archetypes (`Toon`, `Darklord`)
with wiki taxonomy that means nothing for deckbuilding (`Recolored counterpart`, `Type Booster`).

The root cause is that archetypes barely existed as a mechanic in 2006; this is a modern
classification retrofitted onto an old card pool. A filter that silently drops a quarter of its
matches is worse than no filter, so the field was removed — which also removed the project's only
third-party data dependency. The game's own `genres` tagging is the native equivalent.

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
public/img/     card and pack art (generated by scripts/fetch-images.mjs)
```
