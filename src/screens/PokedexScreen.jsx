import React, { useState, useMemo, useCallback, useDeferredValue } from 'react';
import PkCard from '../components/PkCard.jsx';
import PkDetail from '../components/PkDetail.jsx';
import { PLIST, REGIONS } from '../data/index.js';
import { hexToRgba } from '../utils/color.js';
import { normalizeSearchText } from '../utils/progression.js';
import { usePresence } from '../hooks/usePresence.js';

export default function PokedexScreen({ col, setCol, theme, getLoc, onOpenWants }) {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [filter, setFilter] = useState('tous');
  const [sel, setSel] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const detailPresence = usePresence(detailOpen, 210);
  const [dexMode, setDexMode] = useState('national');
  const [regionId, setRegionId] = useState(REGIONS[0].id);
  const [isScrolled, setIsScrolled] = useState(false);

  const base = useMemo(() => {
    if (dexMode === 'regional') {
      const r = REGIONS.find(x => x.id === regionId) || REGIONS[0];
      return PLIST.filter(p => p.id >= r.range[0] && p.id <= r.range[1]);
    }
    return PLIST;
  }, [dexMode, regionId]);

  const filtered = useMemo(() => {
    const rawQ = normalizeSearchText(deferredSearch);
    const numQ = rawQ.replace(/^#/, '').replace(/^0+/, '');
    return base.filter(p => {
      if (rawQ) {
        const normName = normalizeSearchText(p.name);
        const padId = String(p.id).padStart(3, '0');
        const matchesName = normName.includes(rawQ);
        const matchesId =
          String(p.id).includes(numQ || rawQ) ||
          padId.includes(rawQ.replace(/^#/, ''));
        if (!matchesName && !matchesId) return false;
      }
      const s = col[p.id];
      if (filter === 'rangé' && s !== 'rangé') return false;
      if (filter === 'en main' && s !== 'en main') return false;
      if (filter === 'manquant' && s) return false;
      return true;
    });
  }, [base, deferredSearch, filter, col]);

  const cnt = useMemo(() => {
    let r = 0;
    let m = 0;
    for (let i = 0; i < base.length; i++) {
      const s = col[base[i].id];
      if (s === 'rangé') r++;
      else if (s === 'en main') m++;
    }
    return { r, m, t: base.length };
  }, [base, col]);

  const handleTap = useCallback((p) => {
    setSel(p);
    setDetailOpen(true);
  }, []);

  const handleStatusCycle = useCallback((id, next) => {
    setCol(c => ({ ...c, [id]: next }));
  }, [setCol]);

  const handleBack = useCallback(() => {
    setDetailOpen(false);
    const lastId = sel?.id;
    if (lastId) {
      setTimeout(() => {
        const el = document.getElementById(`pk-card-${lastId}`);
        if (el) {
          el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
        }
      }, 0);
    }
  }, [sel?.id]);

  const handleSetStatus = useCallback((s) => {
    if (!sel) return;
    setCol(c => ({ ...c, [sel.id]: s }));
  }, [sel, setCol]);

  const handleNavigate = useCallback((nextP) => {
    setSel(nextP);
    setDetailOpen(true);
  }, []);

  const resetFilters = () => {
    setSearch('');
    setFilter('tous');
  };

  const FLTS = [
    { k: 'tous', l: 'Tous', c: theme.accent },
    { k: 'rangé', l: '✓ Rangé', c: '#22c55e' },
    { k: 'en main', l: '✋ En main', c: '#f59e0b' },
    { k: 'manquant', l: '○ Manquant', c: 'rgba(255,255,255,.65)' }
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, height: '100%', width: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header compact avec bordure translucide iOS au scroll */}
      <div className={`ios-header${isScrolled ? ' is-scrolled' : ''}`} style={{ flexShrink: 0, padding: '14px 14px 8px', zIndex: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: -0.4, lineHeight: 1.15 }}>
              Pokédex
            </h1>
            <span style={{ fontSize: 15, fontWeight: 700, color: theme.accent, fontVariantNumeric: 'tabular-nums' }}>
              {cnt.r + cnt.m}
              <span style={{ color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 500, fontSize: 13 }}>/{cnt.t}</span>
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontVariantNumeric: 'tabular-nums' }}>
            {[
              { c: '#22c55e', v: cnt.r, lbl: 'Rangé' },
              { c: '#f59e0b', v: cnt.m, lbl: 'En main' },
              { c: 'rgba(255,255,255,.35)', v: cnt.t - cnt.r - cnt.m, lbl: 'Manquant' }
            ].map((x) => (
              <span
                key={x.lbl}
                title={`${x.lbl} : ${x.v}`}
                style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-secondary, rgba(255,255,255,.76))' }}
              >
                <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: x.c, display: 'inline-block' }} />
                {x.v}
              </span>
            ))}
          </div>
        </div>

        {/* iOS Sliding Segmented Control */}
        <div
          role="group"
          aria-label="Mode du Pokédex"
          style={{
            position: 'relative',
            display: 'flex',
            background: 'var(--surface-2, rgba(255,255,255,.08))',
            borderRadius: 10,
            padding: 3,
            marginBottom: 8
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 3,
              bottom: 3,
              left: 3,
              width: 'calc(50% - 3px)',
              borderRadius: 7,
              background: theme.accent,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
              transform: dexMode === 'regional' ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
              transition: 'transform 240ms var(--ease-ios)',
              pointerEvents: 'none'
            }}
          />
          {[
            { id: 'national', l: 'National' },
            { id: 'regional', l: 'Régional' }
          ].map(m => {
            const active = dexMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDexMode(m.id)}
                style={{
                  position: 'relative',
                  zIndex: 1,
                  flex: 1,
                  padding: '7px 0',
                  minHeight: 34,
                  borderRadius: 7,
                  border: 'none',
                  background: 'transparent',
                  color: active ? (theme.accentFg || '#0a0a0f') : 'var(--text-secondary, rgba(255,255,255,.76))',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 700,
                  fontFamily: 'inherit',
                  transition: 'color 200ms var(--ease-out)'
                }}
              >
                {m.l}
              </button>
            );
          })}
        </div>

        {/* Region tabs (visible in regional mode only) */}
        {dexMode === 'regional' && (
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4, marginBottom: 4 }}>
            {REGIONS.map(r => {
              const active = regionId === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRegionId(r.id)}
                  style={{
                    padding: '6px 14px',
                    minHeight: 34,
                    borderRadius: 20,
                    flexShrink: 0,
                    border: active ? `1px solid ${theme.accent}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    background: active ? hexToRgba(theme.accent, 0.16) : 'transparent',
                    color: active ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: 'inherit'
                  }}
                >
                  {r.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Search input (16px to prevent iOS Safari auto-zoom) */}
        <div style={{
          background: 'var(--surface-2, rgba(255,255,255,.08))',
          borderRadius: 10,
          padding: '4px 10px',
          minHeight: 42,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 8,
          border: '1px solid var(--border-subtle, rgba(255,255,255,.12))'
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted, rgba(255,255,255,.62))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <label htmlFor="pokedex-search" className="sr-only">Rechercher un Pokémon par nom ou numéro</label>
          <input
            id="pokedex-search"
            type="search"
            value={search}
            onChange={ev => setSearch(ev.target.value)}
            placeholder="Nom ou #numéro (ex: Évoli, #025)..."
            autoComplete="off"
            spellCheck={false}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              fontSize: 16,
              flex: 1,
              minWidth: 0,
              fontFamily: 'inherit',
              padding: '4px 0'
            }}
          />
          {search && (
            <button
              type="button"
              aria-label="Effacer la recherche"
              onClick={() => setSearch('')}
              style={{
                background: 'rgba(255,255,255,.1)',
                border: 'none',
                borderRadius: '50%',
                color: '#fff',
                cursor: 'pointer',
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                flexShrink: 0
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Status filters + count */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
            {FLTS.map(f => {
              const active = filter === f.k;
              return (
                <button
                  key={f.k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.k)}
                  style={{
                    padding: '6px 12px',
                    minHeight: 34,
                    borderRadius: 20,
                    flexShrink: 0,
                    border: active ? `1px solid ${f.c}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    background: active ? hexToRgba(f.c.startsWith('#') ? f.c : '#888888', 0.16) : 'transparent',
                    color: active ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    fontFamily: 'inherit'
                  }}
                >
                  {f.l}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontVariantNumeric: 'tabular-nums' }}>
              {filtered.length}
            </span>
            {onOpenWants && (
              <button
                type="button"
                onClick={onOpenWants}
                aria-label="Ouvrir la liste de manquants Cardmarket"
                className="interactive-card"
                style={{
                  padding: '6px 10px',
                  minHeight: 34,
                  borderRadius: 18,
                  border: `1px solid ${hexToRgba(theme.accent, 0.45)}`,
                  background: hexToRgba(theme.accent, 0.14),
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: 'inherit',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <span aria-hidden="true">📋</span>
                <span>Wants</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scroll Container */}
      <div
        className="scroll-region"
        onScroll={(e) => {
          const next = e.currentTarget.scrollTop > 4;
          if (next !== isScrolled) setIsScrolled(next);
        }}
        style={{
          flex: '1 1 0%',
          overflowY: 'auto',
          padding: '6px 14px 16px'
        }}
      >
        <div
          data-tour="pokedex-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))',
            gap: 8,
            alignContent: 'start'
          }}
        >
          {filtered.map((p, idx) => (
            <PkCard
              key={p.id}
              p={p}
              status={col[p.id]}
              onTap={handleTap}
              onStatusCycle={handleStatusCycle}
              isFirst={idx === 0}
              eager={idx < 9}
            />
          ))}
        </div>

        {filtered.length === 0 && (
          <div style={{
            textAlign: 'center',
            color: 'var(--text-muted, rgba(255,255,255,.62))',
            padding: '44px 16px',
            fontSize: 14
          }}>
            <div style={{ marginBottom: 12 }}>Aucun Pokémon ne correspond à ces filtres.</div>
            {(search || filter !== 'tous') && (
              <button
                type="button"
                onClick={resetFilters}
                style={{
                  padding: '9px 18px',
                  borderRadius: 10,
                  border: `1px solid ${theme.accent}`,
                  background: hexToRgba(theme.accent, 0.16),
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                Effacer les filtres
              </button>
            )}
          </div>
        )}
      </div>

      {/* Detail Overlay with iOS NavigationStack enter/exit & edge-swipe back */}
      {detailPresence.mounted && sel && (
        <PkDetail
          key={sel.id}
          p={sel}
          status={col[sel.id]}
          col={col}
          phase={detailPresence.phase}
          onBack={handleBack}
          onSet={handleSetStatus}
          onNavigate={handleNavigate}
          theme={theme}
          getLoc={getLoc}
        />
      )}
    </div>
  );
}
