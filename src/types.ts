export type CardType = 'Monster' | 'Spell' | 'Trap';
export type BanStatus = 'Forbidden' | 'Limited' | 'Semi-Limited' | 'Unlimited';

export interface CardSource {
  type: 'pack' | 'bonus';
  name: string;
  rarity?: string | null;
  unlock?: string | null;
  detail?: string | null;
}

export interface Card {
  id: number;
  name: string;
  nameIt?: string | null;
  wikiPage: string;
  /** Page that actually exists, for the outbound link. */
  wikiLink: string;
  hasGamePage: boolean;
  cardType: CardType;
  text: string | null;
  password: string | null;
  genres: string[];
  rarity: string | null;
  /** Monsters only. */
  race?: string | null;
  monsterTypes?: string[];
  attribute?: string | null;
  level?: number | null;
  /** -1 encodes a "?" printed value. */
  atk?: number | null;
  def?: number | null;
  /** Spells and Traps only. */
  spellTrapType?: string;
  isToken: boolean;
  gameOriginal: boolean;
  sources: CardSource[];
  banStatus: BanStatus;
  banStatusGameOriginal: BanStatus;
}

export interface Pack {
  page: string;
  name: string;
  unlock: string;
  size: number | null;
  coverCard: string | null;
  cost: number | null;
  count: number;
  slug: string;
  derivedFrom: string[] | null;
}
