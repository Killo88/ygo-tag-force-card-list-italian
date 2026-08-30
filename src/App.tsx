import { useEffect, useMemo, useState } from 'react';
import cardsData from './data/cards.json';
import packsData from './data/packs.json';
import type { Card, Pack } from './types';
import { applyFilters, countActive, EMPTY_FILTERS, filtersFromParams, filtersToParams, type Filters } from './filters';
import FilterPanel from './components/FilterPanel';
import CardTable, { type SortKey } from './components/CardTable';
import CardDetail from './components/CardDetail';
import PackView from './components/PackView';

const CARDS = cardsData as Card[];
const PACKS = packsData as Pack[];

const uniqueSorted = (values: (string | null | undefined)[]) =>
  [...new Set(values.filter((v): v is string => Boolean(v)))].sort();

export default function App() {
  const [filters, setFilters] = useState<Filters>(() => filtersFromParams(new URLSearchParams(location.search)));
  const [sort, setSort] = useState<SortKey>('id');
  const [desc, setDesc] = useState(false);
  const [selected, setSelected] = useState<Card | null>(null);
  const [tab, setTab] = useState<'cards' | 'packs'>('cards');

  // Keep the URL in step with the filters so a view can be bookmarked or shared.
  useEffect(() => {
    const qs = filtersToParams(filters).toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  }, [filters]);

  const facets = useMemo(() => ({
    races: uniqueSorted(CARDS.map((c) => c.race)),
    packs: PACKS.map((p) => p.name).sort(),
    monsterTypes: uniqueSorted(CARDS.flatMap((c) => c.monsterTypes ?? [])),
    spellTrapTypes: uniqueSorted(CARDS.map((c) => c.spellTrapType)),
  }), []);

  const visible = useMemo(() => {
    const rows = applyFilters(CARDS, filters);
    const dir = desc ? -1 : 1;
    return [...rows].sort((a, b) => {
      const x = a[sort] ?? null;
      const y = b[sort] ?? null;
      // Blanks always sort last, regardless of direction.
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
      return String(x).localeCompare(String(y)) * dir;
    });
  }, [filters, sort, desc]);

  const update = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  const handleSort = (key: SortKey) => {
    if (key === sort) setDesc((d) => !d);
    else { setSort(key); setDesc(false); }
  };

  return (
    <div className="app">
      <header className="topbar">
        <h1>Yu-Gi-Oh! GX Tag Force — Card List</h1>
        <span className="sub">{CARDS.length} cards · {PACKS.length} packs</span>
        <div className="spacer" />
        <div className="tabs" role="tablist">
          <button className="tab" role="tab" aria-selected={tab === 'cards'} onClick={() => setTab('cards')}>Cards</button>
          <button className="tab" role="tab" aria-selected={tab === 'packs'} onClick={() => setTab('packs')}>Packs</button>
        </div>
      </header>

      <div className="body">
        {tab === 'cards' && (
          <FilterPanel filters={filters} facets={facets} activeCount={countActive(filters)}
            onChange={update} onReset={() => setFilters(EMPTY_FILTERS)} />
        )}

        <main className="main">
          {tab === 'cards' ? (
            <>
              <div className="count">
                <b>{visible.length.toLocaleString()}</b> of {CARDS.length.toLocaleString()} cards
                {filters.pack && <> · in <b>{filters.pack}</b></>}
              </div>
              <CardTable cards={visible} sort={sort} desc={desc} onSort={handleSort}
                selected={selected} onSelect={setSelected} />
            </>
          ) : (
            <PackView packs={PACKS} onSelect={(name) => {
              setFilters({ ...EMPTY_FILTERS, pack: name });
              setTab('cards');
            }} />
          )}
        </main>

        {tab === 'cards' && selected && (
          <CardDetail
            card={selected}
            onClose={() => setSelected(null)}
            onSelectPack={(name) => setFilters({ ...EMPTY_FILTERS, pack: name })}
          />
        )}
      </div>
    </div>
  );
}
