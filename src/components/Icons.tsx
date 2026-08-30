import type { Card } from '../types';
import { frameOf } from '../cardFrame';

const ICONS = `${import.meta.env.BASE_URL}img/icons/`;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Attribute symbol as printed on the card. Falls back to nothing if unknown. */
export function AttributeIcon({ attribute, size = 16 }: { attribute?: string | null; size?: number }) {
  if (!attribute) return null;
  return (
    <img className="icon" src={`${ICONS}attr-${slug(attribute)}.svg`}
      alt={attribute} title={attribute} width={size} height={size} loading="lazy" />
  );
}

/** Monster Type (Dragon, Spellcaster, …) icon. */
export function TypeIcon({ race, size = 16 }: { race?: string | null; size?: number }) {
  if (!race) return null;
  return (
    <img className="icon" src={`${ICONS}type-${slug(race)}.svg`}
      alt="" title={race} width={size} height={size} loading="lazy" />
  );
}

/**
 * The card's own kind: Spells and Traps get their property icon (Continuous,
 * Quick-Play, Counter…), monsters get their frame (Normal, Effect, Fusion,
 * Ritual). Both halves come from Tag Force 1's own icon set, so the Type
 * column is iconified consistently rather than only for one card type.
 */
export function CardTypeIcon({ card, size = 16 }: { card: Card; size?: number }) {
  let file: string;
  let label: string;

  if (card.cardType === 'Spell' || card.cardType === 'Trap') {
    const prop = card.spellTrapType ?? 'Normal';
    file = `${card.cardType.toLowerCase()}-${slug(prop)}.png`;
    label = `${prop} ${card.cardType}`;
  } else {
    const frame = frameOf(card);
    // Flip/Toon/Spirit/Union are Effect monsters and share its frame.
    const name = frame === 'normal' ? 'Normal'
      : frame === 'ritual' ? 'Ritual'
      : frame === 'fusion' ? 'Fusion' : 'Effect';
    file = `frame-${slug(name)}.png`;
    label = `${name} Monster`;
  }

  return (
    <img className="icon" src={`${ICONS}${file}`} alt="" title={label}
      width={size} height={size} loading="lazy" />
  );
}

export function LevelIcon({ size = 14 }: { size?: number }) {
  return <img className="icon" src={`${ICONS}level.png`} alt="Level" title="Level"
    width={size} height={size} loading="lazy" />;
}

// ATK and DEF have no printed symbol, so these are drawn rather than fetched.
export function AtkIcon({ size = 14 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-label="ATK" role="img">
      <title>ATK</title>
      <path fill="currentColor" d="M6.9 2 4 4.9l9.1 9.1 2.9-2.9L6.9 2Zm10.3 12.4-2.8 2.8 1.4 1.4-1.4 1.5 1.4 1.4 4.3-4.2-1.5-1.5-1.4 1.4-1.4-1.4ZM3 17.6 4.4 19 3 20.4 4.4 21.9l4.3-4.3-1.5-1.4-1.4 1.4-1.4-1.4L3 17.6Z" />
    </svg>
  );
}

export function DefIcon({ size = 14 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-label="DEF" role="img">
      <title>DEF</title>
      <path fill="currentColor" d="M12 2 4 5v6.5c0 5 3.4 9.4 8 10.5 4.6-1.1 8-5.5 8-10.5V5l-8-3Zm0 2.2 6 2.2v5.1c0 3.9-2.5 7.4-6 8.4-3.5-1-6-4.5-6-8.4V6.4l6-2.2Z" />
    </svg>
  );
}

/**
 * Ban status, by shape so the three read apart at 14px even before colour:
 * a slashed circle for Forbidden, a hazard triangle for Limited, and an
 * exclamation in a circle for Semi-Limited. Unlimited draws nothing, since an
 * icon on 2368 unrestricted cards would be noise.
 *
 * Drawn rather than downloaded: no canonical asset exists. Yugipedia renders
 * status as text, YGOPRODeck hosts no banlist image (every path 404s) and uses
 * Font Awesome Pro elsewhere, and the game itself has no limit icon. Uses
 * currentColor, so each inherits the .ban-* colour already on the cell.
 */
export function BanIcon({ status, size = 14 }: { status: string; size?: number }) {
  if (status === 'Unlimited') return null;

  const common = {
    className: 'icon', width: size, height: size,
    viewBox: '0 0 24 24', role: 'img' as const, 'aria-label': status,
  };
  const stroke = {
    fill: 'none', stroke: 'currentColor', strokeWidth: 2.2,
    strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  };

  if (status === 'Forbidden') {
    return (
      <svg {...common}><title>{status}</title>
        <circle cx="12" cy="12" r="9" {...stroke} />
        <line x1="5.6" y1="18.4" x2="18.4" y2="5.6" {...stroke} />
      </svg>
    );
  }

  if (status === 'Limited') {
    return (
      <svg {...common}><title>{status}</title>
        <path d="M12 3.4 22.2 20.6H1.8L12 3.4Z" {...stroke} />
        <line x1="12" y1="10.2" x2="12" y2="14.8" {...stroke} />
        <circle cx="12" cy="17.7" r="1.15" fill="currentColor" />
      </svg>
    );
  }

  // Semi-Limited
  return (
    <svg {...common}><title>{status}</title>
      <circle cx="12" cy="12" r="9" {...stroke} />
      <line x1="12" y1="7.3" x2="12" y2="12.9" {...stroke} />
      <circle cx="12" cy="16.3" r="1.25" fill="currentColor" />
    </svg>
  );
}
