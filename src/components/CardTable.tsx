import type React from 'react';
import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Card } from '../types';
import { frameOf } from '../cardFrame';
import { RARITY_CLASS, rarityIn } from '../rarity';
import { AttributeIcon, TypeIcon, CardTypeIcon, LevelIcon, AtkIcon, DefIcon, BanIcon } from './Icons';

export type SortKey = 'id' | 'name' | 'cardType' | 'attribute' | 'race' | 'level' | 'atk' | 'def' | 'banStatus' | 'rarity';

interface Column {
  key: SortKey;
  label: string;
  width: string;
  numeric?: boolean;
  icon?: () => React.ReactNode;
}

const RARITY_COLUMN: Column = { key: 'rarity', label: 'Rarity', width: '104px' };

// On a phone the full 884px of fixed columns cannot fit, so drop to the few
// that matter for scanning and let Name take the rest.
const COMPACT_KEYS: SortKey[] = ['name', 'level', 'atk', 'banStatus'];
const COMPACT_WIDTH: Partial<Record<SortKey, string>> = {
  level: '44px', atk: '62px', banStatus: '46px',
};

const COLUMNS: Column[] = [
  { key: 'id', label: '#', width: '64px', numeric: true },
  { key: 'name', label: 'Name', width: 'auto' },
  { key: 'cardType', label: 'Type', width: '176px' },
  { key: 'attribute', label: 'Attr', width: '96px' },
  { key: 'race', label: 'Monster type', width: '120px' },
  { key: 'level', label: 'Lv', width: '58px', numeric: true, icon: () => <LevelIcon /> },
  { key: 'atk', label: 'ATK', width: '74px', numeric: true, icon: () => <AtkIcon /> },
  { key: 'def', label: 'DEF', width: '74px', numeric: true, icon: () => <DefIcon /> },
  { key: 'banStatus', label: 'Ban', width: '118px' },
];

const ROW_HEIGHT = 30;
const stat = (v: number | null | undefined) => (v == null ? '' : v < 0 ? '?' : String(v));

const subtype = (c: Card) =>
  c.cardType === 'Monster' ? (c.monsterTypes ?? []).join(' / ') : `${c.spellTrapType} ${c.cardType}`;

export default function CardTable({ cards, sort, desc, onSort, selected, onSelect, pack, compact }: {
  cards: Card[];
  sort: SortKey;
  desc: boolean;
  onSort: (key: SortKey) => void;
  selected: Card | null;
  onSelect: (c: Card) => void;
  /** When filtered to a single pack, show that pack's rarity as a column. */
  pack: string | null;
  /** Narrow viewport: fewer columns, and Ban shown as its icon alone. */
  compact: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const full = pack ? [...COLUMNS, RARITY_COLUMN] : COLUMNS;
  const columns = compact
    ? COMPACT_KEYS.map((k) => {
        const c = full.find((x) => x.key === k)!;
        return { ...c, width: COMPACT_WIDTH[k] ?? c.width };
      })
    : full;

  // 2451 rows is well past what the DOM handles comfortably, so only the
  // visible window is rendered; padding rows preserve the scrollbar geometry.
  const virtualizer = useVirtualizer({
    count: cards.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });

  const items = virtualizer.getVirtualItems();
  const padTop = items.length ? items[0].start : 0;
  const padBottom = items.length ? virtualizer.getTotalSize() - items[items.length - 1].end : 0;

  return (
    <div className="scroll" ref={scrollRef}>
      <table>
        <colgroup>{columns.map((c) => <col key={c.key} style={{ width: c.width }} />)}</colgroup>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.numeric ? 'num' : ''} onClick={() => onSort(c.key)}
                title={`Sort by ${c.label}`}>
                {c.icon?.()}{c.label}{sort === c.key && <span className="arrow"> {desc ? '▼' : '▲'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {padTop > 0 && <tr className="pad" style={{ height: padTop }} />}
          {items.map((v) => {
            const c = cards[v.index];
            return (
              <tr key={c.id} className={`row-${frameOf(c)}`} style={{ height: ROW_HEIGHT }}
                aria-selected={selected?.id === c.id} onClick={() => onSelect(c)}>
                {columns.map((col) => {
                  switch (col.key) {
                    case 'id': return <td key="id" className="num">{c.id}</td>;
                    case 'name': return <td key="name" title={c.name}>{c.name}</td>;
                    case 'cardType': return (
                      <td key="cardType" className={`frame-${frameOf(c)}`} title={subtype(c)}>
                        <CardTypeIcon card={c} />{subtype(c)}
                      </td>);
                    case 'attribute': return (
                      <td key="attribute" className={c.attribute ? `attr-${c.attribute}` : ''}
                        title={c.attribute ?? ''}>
                        <AttributeIcon attribute={c.attribute} />{c.attribute ?? ''}
                      </td>);
                    case 'race': return (
                      <td key="race" title={c.race ?? ''}><TypeIcon race={c.race} />{c.race ?? ''}</td>);
                    case 'level': return <td key="level" className="num">{c.level ?? ''}</td>;
                    case 'atk': return <td key="atk" className="num">{stat(c.atk)}</td>;
                    case 'def': return <td key="def" className="num">{stat(c.def)}</td>;
                    case 'banStatus': return (
                      <td key="ban" className={`ban ban-${c.banStatus}`} title={c.banStatus}>
                        <BanIcon status={c.banStatus} />
                        {compact ? '' : c.banStatus === 'Unlimited' ? '—' : c.banStatus}
                      </td>);
                    case 'rarity': {
                      const r = rarityIn(c, pack);
                      return <td key="rarity" className={`rarity ${r ? RARITY_CLASS[r] ?? '' : ''}`}>{r ?? '—'}</td>;
                    }
                    default: return null;
                  }
                })}
              </tr>
            );
          })}
          {padBottom > 0 && <tr className="pad" style={{ height: padBottom }} />}
        </tbody>
      </table>
      {cards.length === 0 && <div className="empty">No cards match these filters.</div>}
    </div>
  );
}
