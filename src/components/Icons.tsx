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
