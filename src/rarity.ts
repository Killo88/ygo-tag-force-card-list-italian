import type { Card } from './types';

/** Pull-rate order, best first — used for sorting, since alphabetical is coincidental. */
export const RARITY_RANK: Record<string, number> = {
  'Ultra Rare': 4,
  'Super Rare': 3,
  'Rare': 2,
  'Common': 1,
};

export const RARITY_CLASS: Record<string, string> = {
  'Common': 'rarity-common',
  'Rare': 'rarity-rare',
  'Super Rare': 'rarity-super',
  'Ultra Rare': 'rarity-ultra',
};

/**
 * A card's rarity within one pack. Rarity is global in this game — no card
 * differs between packs — but it is stored per source, so it is read from the
 * matching one.
 */
export function rarityIn(card: Card, packName: string | null): string | null {
  if (!packName) return null;
  return card.sources.find((s) => s.type === 'pack' && s.name === packName)?.rarity ?? null;
}
