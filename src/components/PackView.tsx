import type { Pack } from '../types';

export default function PackView({ packs, onSelect }: {
  packs: Pack[]; onSelect: (packName: string) => void;
}) {
  return (
    <div className="packs">
      <div className="packgrid">
        {packs.map((p) => (
          <div className="packcard" key={p.name} onClick={() => onSelect(p.name)}
            role="button" tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(p.name)}>
            <h3>{p.name}</h3>
            <div className="unlock">{p.unlock}</div>
            <div className="stats">
              <span className="tag">{p.count} cards</span>
              {p.cost != null && <span className="tag">{p.cost} DP</span>}
              {p.coverCard && <span className="tag">Cover: {p.coverCard}</span>}
              {p.derivedFrom && <span className="tag" title={p.derivedFrom.join(', ')}>compilation</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
