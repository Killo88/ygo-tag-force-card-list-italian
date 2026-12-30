# Yu-Gi-Oh! GX Tag Force — Card List

> **Unofficial fork** adding Italian card names on search.
> Original app by [Kenneth Thomson](https://github.com/KennethThomson/ygo-tag-force-card-list).
> Italian names mostly from [yaml-yugi](https://github.com/DawnbrandBots/yaml-yugi).

**→ [kenneththomson.github.io/ygo-tag-force-card-list](https://kenneththomson.github.io/ygo-tag-force-card-list/)**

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
| On the default ban list | 83 |
| Game Original cards | 20 |

### Sources

| Data | Source |
|---|---|
| Card list + in-game internal IDs | Yugipedia `Gallery of Yu-Gi-Oh! GX Tag Force cards (English)` |
| Card stats and in-game text | `<Name> (Tag Force 1)` pages (988), falling back to the generic card page (1,463) |
| Packs, contents, rarity, unlocks | The 48 individual Booster Pack pages |
| Non-pack sources | Initial Deck, tutorial rewards, Card Converter, Plain Sandwich, story completion, Konami downloads |
| Character rewards | MagicMaster87's Deck Recipe Guide |
| Ban lists | `Default Settings Lists` (default) and `Game Original Lists (Tag Force 1)` (alternate) |
| Card and pack art | Yugipedia in-game screenshots, cropped and re-hosted locally |
| Attribute / Type / Level icons | Yugipedia, re-hosted locally |

### Images

Card art is cropped from the **in-game PSP screenshots**, so it shows the card as the
game renders it rather than a modern TCG scan. Pack covers come from each pack's infobox.
All 2,451 cards and 48 packs are covered.

## Credits

Card and pack art from [Yugipedia](https://yugipedia.com). Card art is Konami's; this is a
non-commercial fan reference tool.