import type { Pack } from '../types';

const IMG = `${import.meta.env.BASE_URL}img/packs/`;

/** Shown above the table while the list is filtered to a single pack. */
export default function PackBanner({ pack, shown, onClear }: {
  pack: Pack;
  shown: number;
  onClear: () => void;
}) {
  return (
    <div className="packbanner">
      <img
        className="art"
        src={`${IMG}${pack.slug}.webp`}
        alt={`${pack.name} booster pack`}
        width={64}
        height={128}
        onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
      />
      <div className="info">
        <h2>{pack.name}</h2>
        <div className="unlock">{pack.unlock}</div>
        <div className="stats">
          <span className="tag">
            {shown === pack.count ? `${pack.count} cards` : `${shown} of ${pack.count} cards`}
          </span>
          {pack.cost != null && <span className="tag">{pack.cost} DP per pack</span>}
          {pack.coverCard && <span className="tag">Cover: {pack.coverCard}</span>}
          {pack.derivedFrom && (
            <span className="tag" title={`Contents drawn from: ${pack.derivedFrom.join(', ')}`}>
              compilation of {pack.derivedFrom.length} packs
            </span>
          )}
        </div>
      </div>
      <button className="clear" onClick={onClear} title="Show all cards again">Clear</button>
    </div>
  );
}
