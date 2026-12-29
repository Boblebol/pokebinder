import React, { useState, useMemo, useRef, useEffect } from 'react';
import PkImg from '../components/PkImg.jsx';
import { REGIONS, PKM, BCFG, TYPE_COLORS, STATUS_CONFIG } from '../data/index.js';
import { CHAPTERS_PDF, REGION_PRINTABLES_BY_ID } from '../data/printables.js';
import { hexToRgba } from '../utils/color.js';

export default function BindersScreen({ col, setCol, bcfg, theme, getLoc }) {
  const [ai, setAi] = useState(0);
  const [toastMsg, setToastMsg] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const toastTimerRef = useRef(null);
  const cfg = bcfg || BCFG;
  const rt = REGIONS[ai] || REGIONS[0];

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const pages = useMemo(() => {
    const pm = {};
    const faceSize = cfg.gridRows * cfg.gridCols;
    Object.values(PKM).forEach(p => {
      const loc = getLoc(p.id);
      if (loc.classeurIdx !== rt.ci) return;
      const vol = loc.volume || 1;
      const pg = loc.page;
      const key = `${vol}-${pg}`;
      if (!pm[key]) {
        pm[key] = {
          key,
          volume: vol,
          classeur: loc.classeur,
          n: pg,
          R: Array(faceSize).fill(null),
          V: Array(faceSize).fill(null)
        };
      }
      const idx = (loc.row - 1) * cfg.gridCols + (loc.col - 1);
      const side = loc.side === 'Recto' ? 'R' : 'V';
      if (idx >= 0 && idx < faceSize) {
        pm[key][side][idx] = { ...p, status: col[p.id] };
      }
    });
    return Object.values(pm).sort((a, b) => a.volume - b.volume || a.n - b.n);
  }, [col, getLoc, rt.ci, cfg.gridRows, cfg.gridCols]);

  const sc = s => s === 'rangé' ? '#22c55e' : s === 'en main' ? '#f59e0b' : 'rgba(255,255,255,.08)';

  const stats = useMemo(() => {
    let ranged = 0;
    let inHand = 0;
    let total = 0;
    for (const pg of pages) {
      for (const cell of [...pg.R, ...pg.V]) {
        if (!cell) continue;
        total++;
        if (cell.status === 'rangé') ranged++;
        else if (cell.status === 'en main') inHand++;
      }
    }
    return { ranged, inHand, owned: ranged + inHand, total };
  }, [pages]);

  const handleCycleCell = (cell) => {
    if (!setCol) return;
    const nextStatus = !cell.status ? 'en main' : cell.status === 'en main' ? 'rangé' : null;
    setCol(prev => ({ ...prev, [cell.id]: nextStatus }));
    const nextCfg = STATUS_CONFIG[nextStatus] || STATUS_CONFIG[null];
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(`${cell.name} → ${nextCfg.icon} ${nextCfg.label}`);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 1800);
  };

  const rRatio = stats.total ? stats.ranged / stats.total : 0;
  const ownedRatio = stats.total ? (stats.ranged + stats.inHand) / stats.total : 0;
  const regionPdf = REGION_PRINTABLES_BY_ID[rt.id];
  const pdfLink = regionPdf || CHAPTERS_PDF;
  const pdfTitle = regionPdf
    ? `Télécharger les ${regionPdf.cards} cartes lore ${regionPdf.name} (PDF A4 · ${regionPdf.sizeLabel})`
    : `Télécharger les feuilles de chapitres (PDF A4 · ${CHAPTERS_PDF.sizeLabel})`;

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div className={`ios-header${isScrolled ? ' is-scrolled' : ''}`} style={{ flexShrink: 0, padding: '14px 16px 8px', zIndex: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: -0.4, lineHeight: 1.15 }}>
            Classeur {String.fromCharCode(65 + rt.ci)} · {rt.name}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <a
              href={pdfLink.href}
              download={pdfLink.filename}
              target="_blank"
              rel="noopener noreferrer"
              title={pdfTitle}
              aria-label={pdfTitle}
              className="interactive-card"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 9px',
                minHeight: 30,
                borderRadius: 8,
                background: hexToRgba(theme.accent, 0.14),
                border: `1px solid ${hexToRgba(theme.accent, 0.42)}`,
                color: '#fff',
                fontSize: 11,
                fontWeight: 700,
                textDecoration: 'none'
              }}
            >
              🖨️ {regionPdf ? 'Lore PDF' : 'Chapitre'}
            </a>
            <span style={{ fontSize: 13, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              <strong style={{ color: '#fff' }}>{stats.owned}</strong>/{stats.total}
            </span>
          </div>
        </div>

        {/* Mini stacked progress bar (GPU scaleX, zero layout thrash) */}
        <div
          aria-label={`${stats.ranged} rangés, ${stats.inHand} en main sur ${stats.total}`}
          style={{ position: 'relative', height: 5, background: 'rgba(255,255,255,.10)', borderRadius: 3, overflow: 'hidden', marginTop: 8 }}
        >
          <div
            className="gpu-bar"
            style={{
              position: 'absolute',
              inset: 0,
              background: '#f59e0b',
              transform: `scaleX(${ownedRatio})`
            }}
          />
          <div
            className="gpu-bar"
            style={{
              position: 'absolute',
              inset: 0,
              background: '#22c55e',
              transform: `scaleX(${rRatio})`
            }}
          />
        </div>

        {/* Region tabs */}
        <div style={{ display: 'flex', gap: 6, marginTop: 10, overflowX: 'auto', paddingBottom: 4 }}>
          {REGIONS.map((r, i) => {
            const active = ai === i;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onClick={() => setAi(i)}
                style={{
                  padding: '7px 13px',
                  minHeight: 34,
                  borderRadius: 10,
                  flexShrink: 0,
                  border: active ? `1px solid ${theme.accent}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                  background: active ? hexToRgba(theme.accent, 0.16) : 'var(--surface-1, rgba(255,255,255,.05))',
                  color: active ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: 'inherit'
                }}
              >
                <span style={{ color: active ? theme.accent : 'var(--text-muted, rgba(255,255,255,.62))', marginRight: 4 }}>
                  {String.fromCharCode(65 + r.ci)}
                </span>
                {r.name}
              </button>
            );
          })}
        </div>

        {/* Colorblind-safe Legend */}
        <div style={{ display: 'flex', gap: 14, marginTop: 4 }}>
          {[
            { c: '#22c55e', i: '✓', l: 'Rangé' },
            { c: '#f59e0b', i: '✋', l: 'En main' },
            { c: 'var(--text-muted, rgba(255,255,255,.62))', i: '○', l: 'Manquant' }
          ].map(x => (
            <div key={x.l} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary, rgba(255,255,255,.76))' }}>
              <span aria-hidden="true" style={{ color: x.c, fontWeight: 700 }}>{x.i}</span>
              <span>{x.l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Pages list */}
      <div
        className="scroll-region"
        onScroll={(e) => {
          const next = e.currentTarget.scrollTop > 4;
          if (next !== isScrolled) setIsScrolled(next);
        }}
        style={{ flex: 1, overflow: 'auto', padding: '6px 14px 28px' }}
      >
        {pages.map((pg, pageIdx) => {
          const pageFilled = [...pg.R, ...pg.V].filter(c => c && c.status).length;
          const pageSlots = [...pg.R, ...pg.V].filter(Boolean).length;

          return (
            <section
              key={pg.key}
              data-tour={pageIdx === 0 ? 'binder-page' : undefined}
              style={{ marginBottom: 16 }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: 8
              }}>
                <h2 style={{
                  fontSize: 11,
                  color: 'var(--text-muted, rgba(255,255,255,.62))',
                  fontWeight: 700,
                  letterSpacing: 0.8,
                  textTransform: 'uppercase'
                }}>
                  {pg.volume > 1 ? `Vol. ${pg.volume} (${pg.classeur}) · ` : ''}Page {pg.n}
                </h2>
                <span style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontVariantNumeric: 'tabular-nums' }}>
                  {pageFilled}/{pageSlots}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                {['R', 'V'].map(k => (
                  <div
                    key={k}
                    style={{
                      flex: 1,
                      background: 'var(--surface-1, rgba(255,255,255,.04))',
                      borderRadius: 10,
                      padding: 8,
                      border: '1px solid var(--border-subtle, rgba(255,255,255,.10))'
                    }}
                  >
                    <div style={{
                      fontSize: 10,
                      color: 'var(--text-muted, rgba(255,255,255,.62))',
                      fontWeight: 700,
                      letterSpacing: 0.5,
                      textTransform: 'uppercase',
                      marginBottom: 6
                    }}>
                      {k === 'R' ? 'Recto' : 'Verso'}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cfg.gridCols}, 1fr)`, gap: 4 }}>
                      {pg[k].map((cell, ci) => {
                        if (!cell) {
                          return (
                            <div
                              key={ci}
                              aria-hidden="true"
                              style={{
                                aspectRatio: '1',
                                borderRadius: 5,
                                background: 'rgba(255,255,255,.02)',
                                border: '1px dashed rgba(255,255,255,.08)'
                              }}
                            />
                          );
                        }
                        const iok = cell.status === 'rangé' || cell.status === 'en main';
                        const tc2 = TYPE_COLORS[cell.types[0]] || '#888888';
                        const stCfg = STATUS_CONFIG[cell.status] || STATUS_CONFIG[null];
                        const padId = String(cell.id).padStart(3, '0');

                        return (
                          <button
                            key={ci}
                            type="button"
                            title={`#${padId} ${cell.name} — ${stCfg.label}`}
                            aria-label={`#${padId} ${cell.name}, ${stCfg.label}. Appuyer pour changer le statut`}
                            onClick={() => handleCycleCell(cell)}
                            className="interactive-card"
                            style={{
                              aspectRatio: '1',
                              minWidth: 32,
                              minHeight: 32,
                              borderRadius: 5,
                              background: iok ? hexToRgba(tc2, 0.14) : 'rgba(255,255,255,.04)',
                              border: `1px solid ${iok ? hexToRgba(sc(cell.status), 0.6) : 'rgba(255,255,255,.09)'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              position: 'relative',
                              cursor: 'pointer',
                              padding: 2
                            }}
                          >
                            <PkImg
                              p={cell}
                              sz={30}
                              xs={{ borderRadius: 4, opacity: iok ? 1 : 0.18 }}
                            />
                            {iok && (
                              <>
                                <span
                                  aria-hidden="true"
                                  style={{
                                    position: 'absolute',
                                    top: 2,
                                    right: 2,
                                    fontSize: 9,
                                    lineHeight: 1,
                                    fontWeight: 800,
                                    color: sc(cell.status),
                                    background: 'rgba(10,10,15,0.75)',
                                    borderRadius: 4,
                                    padding: '1px 2px'
                                  }}
                                >
                                  {cell.status === 'rangé' ? '✓' : '✋'}
                                </span>
                                <div style={{
                                  position: 'absolute',
                                  bottom: 0,
                                  left: 0,
                                  right: 0,
                                  height: 2,
                                  background: sc(cell.status)
                                }} />
                              </>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {pages.length === 0 && (
          <div style={{
            textAlign: 'center',
            color: 'var(--text-muted, rgba(255,255,255,.62))',
            padding: '44px 16px',
            fontSize: 14
          }}>
            Classeur vide
          </div>
        )}
      </div>

      {/* Subtle status feedback pill */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'absolute',
            bottom: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--bg-elevated, #12121a)',
            border: '1px solid var(--border-strong, rgba(255,255,255,.22))',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
            padding: '7px 14px',
            borderRadius: 20,
            boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            zIndex: 15
          }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
