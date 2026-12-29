import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { PLIST, REGIONS } from '../data/index.js';
import { hexToRgba } from '../utils/color.js';
import { normalizeSearchText } from '../utils/progression.js';
import {
  ALL_REGION_IDS,
  CARDMARKET_WANTS_LIMIT,
  filterMissingPokemon,
  formatWantsLines,
  chunkWantsLines,
  getPokemonExportName,
  copyTextToClipboard
} from '../utils/wants.js';
import { useSwipeDismiss } from '../hooks/useSwipeDismiss.js';

const INITIAL_VISIBLE_ROWS = 120;

export default function WantsModal({ col, theme, phase = 'entered', onClose }) {
  const [selectedRegions, setSelectedRegions] = useState(() => new Set(ALL_REGION_IDS));
  const [onlyStartedFamilies, setOnlyStartedFamilies] = useState(false);
  const [onlyLegendaries, setOnlyLegendaries] = useState(false);
  const [includeInHand, setIncludeInHand] = useState(false);
  const [excludedIds, setExcludedIds] = useState(() => new Set());
  const [lang, setLang] = useState('en');
  const [withQuantity, setWithQuantity] = useState(false);
  const [englishNames, setEnglishNames] = useState(null);
  const [listQuery, setListQuery] = useState('');
  const [showAllRows, setShowAllRows] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [copiedState, setCopiedState] = useState(() => ({ sig: '', lots: new Set() }));
  const [copyStatus, setCopyStatus] = useState(null);

  const closeBtnRef = useRef(null);
  const statusTimerRef = useRef(null);

  // Edge-swipe retour iOS depuis le bord gauche
  const { targetRef, backdropRef, handlers } = useSwipeDismiss({
    direction: 'right',
    edgeZone: 36,
    onDismiss: onClose,
    enabled: phase === 'entered'
  });

  // Lazy-load de la table des 1025 noms anglais (~11 Ko, hors bundle initial)
  useEffect(() => {
    let active = true;
    import('../data/pokemonNamesEn.js')
      .then((mod) => {
        if (active) setEnglishNames(mod.POKEMON_NAMES_EN);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Focus clavier différé après la transition d'entrée (anti-saut iOS) + Escape
  useEffect(() => {
    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 330);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  // Compteur de manquants par région (pour aider à décocher)
  const regionMissingCounts = useMemo(() => {
    const counts = {};
    REGIONS.forEach((reg) => {
      let n = 0;
      for (let id = reg.range[0]; id <= reg.range[1]; id++) {
        const st = col[id];
        if (!st || (includeInHand && st === 'en main')) n++;
      }
      counts[reg.id] = n;
    });
    return counts;
  }, [col, includeInHand]);

  // Filtrage principal
  const { candidates, selected } = useMemo(() => {
    return filterMissingPokemon({
      list: PLIST,
      col,
      selectedRegionIds: selectedRegions,
      onlyStartedFamilies,
      onlyLegendaries,
      includeInHand,
      excludedIds
    });
  }, [col, selectedRegions, onlyStartedFamilies, onlyLegendaries, includeInHand, excludedIds]);

  // Nombre d'exclusions manuelles actives parmi les candidats courants
  const activeExcludedCount = candidates.length - selected.length;

  // Lignes formatées + lots de 150 (limite Cardmarket)
  const lines = useMemo(() => {
    return formatWantsLines(selected, { lang, withQuantity, englishNames });
  }, [selected, lang, withQuantity, englishNames]);

  const chunks = useMemo(() => {
    return chunkWantsLines(lines, CARDMARKET_WANTS_LIMIT);
  }, [lines]);

  // Réinitialise automatiquement l'état des lots copiés dès que le contenu change
  const listSignature = `${lines.length}|${lang}|${withQuantity}|${lines[0] || ''}|${lines[lines.length - 1] || ''}`;
  const copiedLots = useMemo(
    () => (copiedState.sig === listSignature ? copiedState.lots : new Set()),
    [copiedState, listSignature]
  );

  // Liste filtrée localement par la recherche rapide dans le panneau
  const displayedCandidates = useMemo(() => {
    const q = normalizeSearchText(listQuery);
    if (!q) return candidates;
    const numQ = q.replace(/^#/, '').replace(/^0+/, '');
    return candidates.filter((p) => {
      const fr = normalizeSearchText(p.name);
      const en = englishNames ? normalizeSearchText(englishNames[p.id - 1] || '') : '';
      return (
        fr.includes(q) ||
        en.includes(q) ||
        String(p.id).includes(numQ || q)
      );
    });
  }, [candidates, listQuery, englishNames]);

  const visibleRows = showAllRows
    ? displayedCandidates
    : displayedCandidates.slice(0, INITIAL_VISIBLE_ROWS);

  const toggleRegion = useCallback((id) => {
    setSelectedRegions((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const togglePokemon = useCallback((id) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const showCopyBanner = useCallback((text, kind = 'success') => {
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    setCopyStatus({ text, kind });
    statusTimerRef.current = setTimeout(() => setCopyStatus(null), 3500);
  }, []);

  const handleCopyChunk = useCallback(async (chunk) => {
    if (!chunk || !chunk.text) return;
    const ok = await copyTextToClipboard(chunk.text);
    if (ok) {
      setCopiedState((prev) => {
        const nextLots = prev.sig === listSignature ? new Set(prev.lots) : new Set();
        nextLots.add(chunk.index);
        return { sig: listSignature, lots: nextLots };
      });
      const msg = chunks.length > 1
        ? `Lot ${chunk.index}/${chunks.length} copié (${chunk.count} Pokémon)`
        : `${chunk.count} Pokémon copié${chunk.count > 1 ? 's' : ''} dans le presse-papiers`;
      showCopyBanner(msg, 'success');
    } else {
      setShowPreview(true);
      showCopyBanner('Accès presse-papiers refusé : copie le texte dans l’aperçu ci-dessous.', 'error');
    }
  }, [chunks.length, listSignature, showCopyBanner]);

  const isMultiLot = chunks.length > 1;
  const fullPreviewText = lines.join('\n');

  return (
    <>
      <div
        ref={backdropRef}
        className="ios-push-backdrop"
        data-phase={phase}
        aria-hidden="true"
      />
      <div
        ref={targetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Liste de manquants Cardmarket"
        className="ios-push-screen"
        data-phase={phase}
        {...handlers}
        style={{
          background: theme.bg,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Top bar unie (raccord propre sous .pwa-status-bar iOS) */}
        <div style={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '12px 14px 10px',
          background: theme.bg,
          borderBottom: '1px solid var(--border-subtle, rgba(255,255,255,.08))'
        }}>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            style={{
              background: 'var(--surface-2, rgba(255,255,255,.09))',
              border: '1px solid var(--border-subtle, rgba(255,255,255,.12))',
              borderRadius: 10,
              color: '#fff',
              padding: '8px 14px',
              minHeight: 38,
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              fontFamily: 'inherit',
              flexShrink: 0
            }}
          >
            ← Fermer
          </button>

          <div style={{ textAlign: 'right', minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
              Liste Cardmarket
            </div>
            <div style={{
              fontSize: 11,
              color: selected.length > 0 ? theme.accent : 'var(--text-muted, rgba(255,255,255,.62))',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums'
            }}>
              {selected.length} Pokémon prêt{selected.length > 1 ? 's' : ''}
            </div>
          </div>
        </div>

        {/* Contenu scrollable */}
        <div className="scroll-region" style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 20px' }}>
          {/* 1. Régions */}
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 14,
            padding: '12px 14px',
            marginBottom: 12,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Régions ({selectedRegions.size}/{REGIONS.length})
              </h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setSelectedRegions(new Set(ALL_REGION_IDS))}
                  disabled={selectedRegions.size === REGIONS.length}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    background: 'transparent',
                    color: selectedRegions.size === REGIONS.length ? 'rgba(255,255,255,.32)' : 'var(--text-secondary, rgba(255,255,255,.8))',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: selectedRegions.size === REGIONS.length ? 'default' : 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  Tout cocher
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRegions(new Set())}
                  disabled={selectedRegions.size === 0}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    background: 'transparent',
                    color: selectedRegions.size === 0 ? 'rgba(255,255,255,.32)' : 'var(--text-secondary, rgba(255,255,255,.8))',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: selectedRegions.size === 0 ? 'default' : 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  Tout décocher
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {REGIONS.map((reg) => {
                const active = selectedRegions.has(reg.id);
                const count = regionMissingCounts[reg.id] || 0;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleRegion(reg.id)}
                    style={{
                      padding: '6px 11px',
                      minHeight: 34,
                      borderRadius: 18,
                      border: active
                        ? `1px solid ${theme.accent}`
                        : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                      background: active ? hexToRgba(theme.accent, 0.16) : 'transparent',
                      color: active ? '#fff' : 'var(--text-muted, rgba(255,255,255,.58))',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    <span aria-hidden="true" style={{ fontSize: 11 }}>{active ? '✓' : '○'}</span>
                    <span>{reg.id === 'meltan' ? 'Meltan' : reg.name}</span>
                    <span style={{ opacity: 0.7, fontSize: 11 }}>{count}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Filtres de réduction */}
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 14,
            padding: '12px 14px',
            marginBottom: 12,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase' }}>
              Réduire la liste
            </h2>

            {[
              {
                id: 'wants-families',
                title: 'Familles à compléter uniquement',
                desc: 'Garde les évolutions manquantes des familles déjà commencées',
                checked: onlyStartedFamilies,
                onToggle: () => setOnlyStartedFamilies(v => !v)
              },
              {
                id: 'wants-legendaries',
                title: 'Légendaires uniquement',
                desc: 'Limite aux duos, trios et quatuors légendaires',
                checked: onlyLegendaries,
                onToggle: () => setOnlyLegendaries(v => !v)
              },
              {
                id: 'wants-in-hand',
                title: 'Inclure « En main »',
                desc: 'Ajoute les cartes possédées mais pas encore rangées',
                checked: includeInHand,
                onToggle: () => setIncludeInHand(v => !v)
              }
            ].map((opt, idx) => (
              <div
                key={opt.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingTop: idx > 0 ? 10 : 0,
                  borderTop: idx > 0 ? '1px solid var(--border-subtle, rgba(255,255,255,.08))' : 'none'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{opt.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', marginTop: 2, lineHeight: 1.35 }}>
                    {opt.desc}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={opt.checked}
                  aria-label={opt.title}
                  onClick={opt.onToggle}
                  className="ios-switch"
                  style={{ backgroundColor: opt.checked ? theme.accent : 'rgba(255,255,255,.18)' }}
                >
                  <span className="ios-switch-thumb" />
                </button>
              </div>
            ))}
          </section>

          {/* 3. Format Cardmarket */}
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 14,
            padding: '12px 14px',
            marginBottom: 12,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}>
            <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase' }}>
              Format Cardmarket
            </h2>

            {/* Langue */}
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { id: 'en', label: '🇬🇧 Anglais (Cardmarket)' },
                { id: 'fr', label: '🇫🇷 Français' }
              ].map((opt) => {
                const active = lang === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLang(opt.id)}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      minHeight: 36,
                      borderRadius: 10,
                      border: active ? `1px solid ${theme.accent}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                      background: active ? hexToRgba(theme.accent, 0.16) : 'transparent',
                      color: active ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Format de ligne */}
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { val: false, label: 'Nom seul (Pikachu)' },
                { val: true, label: 'Decklist (1 Pikachu)' }
              ].map((opt) => {
                const active = withQuantity === opt.val;
                return (
                  <button
                    key={String(opt.val)}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWithQuantity(opt.val)}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      minHeight: 36,
                      borderRadius: 10,
                      border: active ? `1px solid ${theme.accent}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                      background: active ? hexToRgba(theme.accent, 0.16) : 'transparent',
                      color: active ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Zone de copie (lots auto > 150) + feedback + aperçu repliable */}
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 14,
            padding: '12px 14px',
            marginBottom: 12,
            border: `1px solid ${selected.length > 0 ? hexToRgba(theme.accent, 0.35) : 'var(--border-subtle, rgba(255,255,255,.11))'}`
          }}>
            {copyStatus && (
              <div
                role="status"
                aria-live="polite"
                style={{
                  marginBottom: 10,
                  padding: '9px 12px',
                  borderRadius: 10,
                  fontSize: 12,
                  fontWeight: 700,
                  background: copyStatus.kind === 'error' ? 'var(--danger-bg, rgba(239,68,68,.14))' : 'rgba(34, 197, 94, 0.16)',
                  border: `1px solid ${copyStatus.kind === 'error' ? 'var(--danger-border, rgba(239,68,68,.42))' : 'rgba(34, 197, 94, 0.45)'}`,
                  color: '#fff'
                }}
              >
                {copyStatus.kind === 'error' ? '⚠️ ' : '✓ '}{copyStatus.text}
              </div>
            )}

            {isMultiLot ? (
              <div>
                <div style={{
                  fontSize: 12,
                  color: '#fbbf24',
                  fontWeight: 600,
                  marginBottom: 10,
                  lineHeight: 1.4
                }}>
                  ⚠️ Cardmarket limite les Wants à {CARDMARKET_WANTS_LIMIT} lignes : liste découpée en {chunks.length} lots.
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {chunks.map((chunk) => {
                    const isDone = copiedLots.has(chunk.index);
                    return (
                      <button
                        key={chunk.index}
                        type="button"
                        onClick={() => handleCopyChunk(chunk)}
                        className="interactive-card"
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          minHeight: 44,
                          borderRadius: 11,
                          border: isDone ? '1px solid rgba(34,197,94,.5)' : 'none',
                          background: isDone ? 'rgba(34,197,94,.18)' : theme.accent,
                          color: isDone ? '#fff' : (theme.accentFg || '#0a0a0f'),
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontVariantNumeric: 'tabular-nums'
                        }}
                      >
                        <span>
                          {isDone ? '✓ ' : '📋 '}Copier le lot {chunk.index} ({chunk.start}–{chunk.end})
                        </span>
                        <span style={{ opacity: 0.85, fontSize: 12 }}>
                          {isDone ? 'Copié' : `${chunk.count} cartes`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={selected.length === 0}
                onClick={() => chunks[0] && handleCopyChunk(chunks[0])}
                className="interactive-card"
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  minHeight: 48,
                  borderRadius: 12,
                  border: 'none',
                  background: selected.length === 0
                    ? 'rgba(255,255,255,.10)'
                    : (copiedLots.has(1) ? '#22c55e' : theme.accent),
                  color: selected.length === 0
                    ? 'rgba(255,255,255,.4)'
                    : (copiedLots.has(1) ? '#0a0a0f' : (theme.accentFg || '#0a0a0f')),
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: selected.length === 0 ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {selected.length === 0
                  ? 'Copier la liste (0)'
                  : copiedLots.has(1)
                    ? `✓ Liste copiée (${selected.length})`
                    : `📋 Copier la liste (${selected.length})`}
              </button>
            )}

            {/* Aperçu texte repliable (copie manuelle de secours) */}
            {selected.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  aria-expanded={showPreview}
                  onClick={() => setShowPreview(v => !v)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary, rgba(255,255,255,.76))',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '4px 0',
                    fontFamily: 'inherit'
                  }}
                >
                  {showPreview ? '▾ Masquer l’aperçu texte' : '▸ Voir l’aperçu texte (copie manuelle)'}
                </button>
                {showPreview && (
                  <textarea
                    readOnly
                    value={fullPreviewText}
                    aria-label="Aperçu texte de la liste Cardmarket"
                    onFocus={(e) => e.currentTarget.select()}
                    rows={Math.min(10, Math.max(3, lines.length))}
                    style={{
                      width: '100%',
                      marginTop: 6,
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-subtle, rgba(255,255,255,.14))',
                      background: 'rgba(0,0,0,.35)',
                      color: '#fff',
                      fontSize: 13,
                      lineHeight: 1.45,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      resize: 'vertical'
                    }}
                  />
                )}
              </div>
            )}
          </section>

          {/* 5. Sélection individuelle des Pokémon */}
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 14,
            padding: '12px 14px',
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', fontVariantNumeric: 'tabular-nums' }}>
                Pokémon ({selected.length}/{candidates.length})
              </h2>
              {activeExcludedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setExcludedIds(new Set())}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: `1px solid ${hexToRgba(theme.accent, 0.45)}`,
                    background: hexToRgba(theme.accent, 0.14),
                    color: '#fff',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  Tout réinclure ({activeExcludedCount})
                </button>
              )}
            </div>

            {candidates.length > 20 && (
              <div style={{
                background: 'var(--surface-2, rgba(255,255,255,.08))',
                borderRadius: 10,
                padding: '4px 10px',
                minHeight: 40,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 10,
                border: '1px solid var(--border-subtle, rgba(255,255,255,.12))'
              }}>
                <label htmlFor="wants-filter-input" className="sr-only">Filtrer un Pokémon dans la liste</label>
                <input
                  id="wants-filter-input"
                  type="search"
                  value={listQuery}
                  onChange={(e) => setListQuery(e.target.value)}
                  placeholder="Filtrer dans la liste (FR / EN / #)..."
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
                    padding: '2px 0'
                  }}
                />
                {listQuery && (
                  <button
                    type="button"
                    aria-label="Effacer le filtre"
                    onClick={() => setListQuery('')}
                    style={{
                      background: 'rgba(255,255,255,.12)',
                      border: 'none',
                      borderRadius: '50%',
                      color: '#fff',
                      width: 26,
                      height: 26,
                      cursor: 'pointer',
                      fontSize: 12
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            {displayedCandidates.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 8px', fontSize: 13, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                Aucun Pokémon ne correspond aux filtres actifs.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {visibleRows.map((p) => {
                  const checked = !excludedIds.has(p.id);
                  const exportName = getPokemonExportName(p, lang, englishNames);
                  const showFrHint = lang === 'en' && exportName !== p.name;
                  const isInHand = col[p.id] === 'en main';

                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => togglePokemon(p.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '9px 10px',
                        minHeight: 42,
                        borderRadius: 10,
                        border: '1px solid var(--border-subtle, rgba(255,255,255,.07))',
                        background: checked ? 'rgba(255,255,255,.04)' : 'transparent',
                        opacity: checked ? 1 : 0.45,
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontFamily: 'inherit'
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 6,
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 700,
                          background: checked ? theme.accent : 'transparent',
                          color: checked ? (theme.accentFg || '#0a0a0f') : 'transparent',
                          border: checked ? 'none' : '1.5px solid rgba(255,255,255,.35)'
                        }}
                      >
                        ✓
                      </span>
                      <span style={{
                        fontSize: 11,
                        color: 'var(--text-muted, rgba(255,255,255,.55))',
                        fontVariantNumeric: 'tabular-nums',
                        width: 38,
                        flexShrink: 0
                      }}>
                        #{String(p.id).padStart(3, '0')}
                      </span>
                      <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {exportName}
                        {showFrHint && (
                          <span style={{ color: 'var(--text-muted, rgba(255,255,255,.55))', fontWeight: 400, marginLeft: 6, fontSize: 12 }}>
                            ({p.name})
                          </span>
                        )}
                      </span>
                      {isInHand && (
                        <span style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 8,
                          background: 'rgba(245, 158, 11, 0.16)',
                          color: '#f59e0b',
                          flexShrink: 0
                        }}>
                          En main
                        </span>
                      )}
                    </button>
                  );
                })}

                {!showAllRows && displayedCandidates.length > INITIAL_VISIBLE_ROWS && (
                  <button
                    type="button"
                    onClick={() => setShowAllRows(true)}
                    style={{
                      marginTop: 6,
                      width: '100%',
                      padding: '10px 14px',
                      minHeight: 42,
                      borderRadius: 10,
                      border: '1px solid var(--border-subtle, rgba(255,255,255,.14))',
                      background: 'var(--surface-2, rgba(255,255,255,.06))',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                  >
                    Afficher les {displayedCandidates.length - INITIAL_VISIBLE_ROWS} autres Pokémon
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
