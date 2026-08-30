import type { Card } from './types';

export type Frame = 'normal' | 'effect' | 'ritual' | 'fusion' | 'spell' | 'trap';

/**
 * The card's frame colour category, matching the physical card.
 *
 * Order matters: a Fusion or Ritual monster keeps its own frame even when it
 * also has an effect, while Flip/Toon/Spirit/Union are all Effect Monsters and
 * share the orange frame. (In this dataset Toon, Spirit and Union frequently
 * appear without an explicit "Effect" tag, so they are matched by name.)
 */
export function frameOf(card: Card): Frame {
  if (card.cardType === 'Spell') return 'spell';
  if (card.cardType === 'Trap') return 'trap';

  const types = card.monsterTypes ?? [];
  if (types.includes('Fusion')) return 'fusion';
  if (types.includes('Ritual')) return 'ritual';
  if (types.some((t) => ['Effect', 'Flip', 'Toon', 'Spirit', 'Union'].includes(t))) return 'effect';
  return 'normal';
}

/** Human-readable frame name, used for the detail panel and tooltips. */
export const FRAME_LABEL: Record<Frame, string> = {
  normal: 'Normal',
  effect: 'Effect',
  ritual: 'Ritual',
  fusion: 'Fusion',
  spell: 'Spell',
  trap: 'Trap',
};
