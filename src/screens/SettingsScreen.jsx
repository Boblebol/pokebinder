import React, { useState, useEffect, useRef } from 'react';
import { hexToRgba } from '../utils/color.js';
import { safeStorageGet, safeStorageSet } from '../utils/storage.js';
import { CHANGELOG } from '../data/changelog.js';
import { CHAPTERS_PDF, REGION_PRINTABLES } from '../data/printables.js';
import { usePresence } from '../hooks/usePresence.js';
import { useSwipeDismiss } from '../hooks/useSwipeDismiss.js';

function detectIOS() {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.navigator?.standalone || window.matchMedia?.('(display-mode: standalone)').matches);
}

export default function SettingsScreen({ bcfg, setBcfg, theme, themeKey, setThemeKey, themes, onReset, swReg, showUpdate, installPrompt, onInstallPromptClear, onReplayTour }) {
  const [localCfg, setLocalCfg] = useState(() => ({ ...bcfg }));
  const [okk, setOkk] = useState(false);
  const [checking, setChecking] = useState(false);
  const [updateMsg, setUpdateMsg] = useState(null);
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [lastCheck, setLastCheck] = useState(() => safeStorageGet('pokeclasseur_last_update_check'));
  const [showChangelog, setShowChangelog] = useState(false);
  const [showPrintables, setShowPrintables] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const resetSheet = usePresence(confirmResetOpen, 210);
  const { targetRef: sheetRef, backdropRef: sheetBackdropRef, handlers: sheetHandlers } = useSwipeDismiss({
    direction: 'down',
    onDismiss: () => setConfirmResetOpen(false)
  });

  useEffect(() => {
    if (!confirmResetOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setConfirmResetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmResetOpen]);

  const isIOS = detectIOS();
  const isStandalone = detectStandalone();
  const timersRef = useRef([]);

  const schedule = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const hasUnsavedChanges =
    localCfg.gridRows !== bcfg.gridRows ||
    localCfg.gridCols !== bcfg.gridCols ||
    localCfg.familyRule !== bcfg.familyRule ||
    Boolean(localCfg.legendaryRule) !== Boolean(bcfg.legendaryRule);

  const formatLastCheck = (isoString) => {
    if (!isoString) return 'Jamais';
    try {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime())) return 'Jamais';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      return `${day}/${month}/${year} à ${hours}:${minutes}`;
    } catch {
      return 'Jamais';
    }
  };

  const handleCheckUpdate = async () => {
    setUpdateMsg(null);
    if (!swReg) {
      setUpdateMsg({
        kind: 'info',
        text: "La détection de mise à jour n'est pas active dans cet environnement (ex: développement local)."
      });
      return;
    }

    setChecking(true);
    try {
      const registration = await swReg.update();
      const nowStr = new Date().toISOString();
      safeStorageSet('pokeclasseur_last_update_check', nowStr);
      setLastCheck(nowStr);

      if (registration?.waiting || registration?.installing) {
        setUpdateMsg({ kind: 'success', text: 'Une mise à jour est disponible et prête à être installée !' });
      } else {
        setUpdateMsg({ kind: 'info', text: 'Votre application est déjà à jour.' });
      }
    } catch {
      setUpdateMsg({ kind: 'error', text: 'Impossible de vérifier les mises à jour. Vérifiez votre connexion.' });
    } finally {
      setChecking(false);
    }
  };

  const handleInstallUpdate = () => {
    if (swReg && swReg.waiting) {
      swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  };

  const hasUpdate = !!(showUpdate || (swReg && swReg.waiting));

  const upd = (k, v) => {
    setLocalCfg(prev => ({ ...prev, [k]: v }));
  };

  const handleApply = () => {
    setBcfg({ ...localCfg });
    setOkk(true);
    schedule(() => setOkk(false), 2000);
  };

  const handleConfirmReset = () => {
    setConfirmResetOpen(false);
    onReset();
  };

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px 32px' }}>
        {/* Title */}
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: -0.4, lineHeight: 1.15, marginBottom: 14 }}>
          Configuration
        </h1>

        {/* Unsaved changes banner */}
        {hasUnsavedChanges && (
          <div
            role="status"
            style={{
              marginBottom: 12,
              padding: '10px 14px',
              borderRadius: 10,
              background: hexToRgba(theme.accent, 0.14),
              border: `1px solid ${hexToRgba(theme.accent, 0.45)}`,
              color: '#fff',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10
            }}
          >
            <span>Modifications de classeur non appliquées</span>
            <button
              type="button"
              onClick={handleApply}
              style={{
                background: theme.accent,
                color: theme.accentFg || '#0a0a0f',
                border: 'none',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'inherit',
                flexShrink: 0
              }}
            >
              Appliquer
            </button>
          </div>
        )}

        {/* Grid dimensions */}
        <section style={{
          background: 'var(--surface-1, rgba(255,255,255,.05))',
          borderRadius: 12,
          border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
          marginBottom: 12,
          padding: '14px'
        }}>
          <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 }}>
            Format de page
          </h2>
          <div data-tour="page-format" role="group" aria-label="Format de grille des pages" style={{ display: 'flex', gap: 8 }}>
            {[[3, 3], [3, 4], [4, 4]].map(([r, c]) => {
              const on = localCfg.gridRows === r && localCfg.gridCols === c;
              return (
                <button
                  key={`${r}x${c}`}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    upd('gridRows', r);
                    upd('gridCols', c);
                  }}
                  style={{
                    flex: 1,
                    padding: '12px 6px',
                    minHeight: 58,
                    borderRadius: 10,
                    border: on ? `2px solid ${theme.accent}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    background: on ? hexToRgba(theme.accent, 0.16) : 'rgba(255,255,255,.04)',
                    color: on ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))',
                    cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 2, fontVariantNumeric: 'tabular-nums' }}>
                    {r}×{c}
                  </div>
                  <div style={{ fontSize: 11, color: on ? theme.accent : 'var(--text-muted, rgba(255,255,255,.62))' }}>
                    {r * c} cartes
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Family wrapping rule */}
        <section style={{
          background: 'var(--surface-1, rgba(255,255,255,.05))',
          borderRadius: 12,
          border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
          marginBottom: 12,
          padding: '14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 3 }}>
                Règle famille
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted, rgba(255,255,255,.62))', lineHeight: 1.45 }}>
                Ne pas couper une famille d&apos;évolution sur une ligne.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={localCfg.familyRule}
              aria-label="Activer la règle famille"
              onClick={() => upd('familyRule', !localCfg.familyRule)}
              className="ios-switch"
              style={{
                background: localCfg.familyRule ? '#22c55e' : 'rgba(255,255,255,.18)'
              }}
            >
              <span aria-hidden="true" className="ios-switch-thumb" />
            </button>
          </div>
          {localCfg.familyRule && (
            <div style={{
              marginTop: 10,
              padding: '8px 10px',
              borderRadius: 8,
              background: 'rgba(251, 191, 36, 0.10)',
              border: '1px solid rgba(251, 191, 36, 0.30)',
              fontSize: 11,
              color: '#fde68a',
              lineHeight: 1.5
            }}>
              ⚠️ Avec la règle famille, <strong>Kanto</strong> et <strong>Unys</strong> nécessitent <strong>11 pages</strong> de classeur (au lieu de 10) pour loger tous leurs Pokémon sans les couper.
            </div>
          )}

          {/* Legendary grouping rule */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginTop: 14,
            paddingTop: 14,
            borderTop: '1px solid var(--border-subtle, rgba(255,255,255,.09))'
          }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 3 }}>
                Règle légendaires
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted, rgba(255,255,255,.62))', lineHeight: 1.45 }}>
                Regrouper les duos et trios légendaires sur une même ligne.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(localCfg.legendaryRule)}
              aria-label="Activer la règle légendaires"
              onClick={() => upd('legendaryRule', !localCfg.legendaryRule)}
              className="ios-switch"
              style={{
                background: localCfg.legendaryRule ? '#22c55e' : 'rgba(255,255,255,.18)'
              }}
            >
              <span aria-hidden="true" className="ios-switch-thumb" />
            </button>
          </div>
        </section>

        {/* Printable PDFs (Lore cards & Chapter sheets) */}
        <section
          aria-label="PDFs à imprimer pour les classeurs"
          style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 12,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
            marginBottom: 14,
            padding: '14px'
          }}
        >
          <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6 }}>
            Pack Impression (PDF A4 · 300 dpi)
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-secondary, rgba(255,255,255,.76))', lineHeight: 1.45, marginBottom: 10 }}>
            Comblez les cases vides de vos classeurs 3×3 (Règle famille + légendaires) avec des cartes Lore 63×88&nbsp;mm et des feuilles de chapitres par région.
          </p>

          {isOffline && (
            <div style={{
              marginBottom: 10,
              padding: '8px 10px',
              borderRadius: 8,
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              fontSize: 11,
              color: '#fca5a5'
            }}>
              Connexion requise pour télécharger les PDFs (non mis en cache hors-ligne).
            </div>
          )}

          {/* Chapter Sheets PDF */}
          <a
            href={CHAPTERS_PDF.href}
            download={CHAPTERS_PDF.filename}
            target="_blank"
            rel="noopener noreferrer"
            className="interactive-card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '11px 12px',
              minHeight: 48,
              borderRadius: 10,
              background: hexToRgba(theme.accent, 0.14),
              border: `1px solid ${hexToRgba(theme.accent, 0.42)}`,
              color: '#fff',
              textDecoration: 'none',
              marginBottom: 8
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', lineHeight: 1.3 }}>
                📖 {CHAPTERS_PDF.label}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary, rgba(255,255,255,.78))', marginTop: 2 }}>
                Jaquettes, cartes &amp; plages Pokédex · {CHAPTERS_PDF.pages} pages · {CHAPTERS_PDF.sizeLabel}
              </div>
            </div>
            <span
              aria-hidden="true"
              style={{
                flexShrink: 0,
                padding: '5px 9px',
                borderRadius: 8,
                background: theme.accent,
                color: theme.accentFg || '#0a0a0f',
                fontSize: 11,
                fontWeight: 700
              }}
            >
              PDF
            </span>
          </a>

          {/* Collapsible 9 Regions Lore Cards */}
          <div>
            <button
              type="button"
              aria-expanded={showPrintables}
              onClick={() => setShowPrintables(v => !v)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '8px 0',
                minHeight: 40,
                fontFamily: 'inherit'
              }}
            >
              <span style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.82))', fontWeight: 600 }}>
                🃏 Cartes Lore par région (9 régions · 181 cartes)
              </span>
              <span
                aria-hidden="true"
                style={{
                  fontSize: 14,
                  color: 'var(--text-muted, rgba(255,255,255,.62))',
                  transition: 'transform 0.2s',
                  display: 'inline-block',
                  transform: showPrintables ? 'rotate(180deg)' : 'rotate(0deg)'
                }}
              >
                ▾
              </span>
            </button>

            {showPrintables && (
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {REGION_PRINTABLES.map((item) => (
                  <a
                    key={item.regionId}
                    href={item.href}
                    download={item.filename}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 11px',
                      minHeight: 44,
                      borderRadius: 9,
                      background: 'rgba(255,255,255,.04)',
                      border: '1px solid var(--border-subtle, rgba(255,255,255,.10))',
                      color: '#fff',
                      textDecoration: 'none'
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>
                        <span style={{ color: theme.accent, marginRight: 6, fontWeight: 700 }}>{item.binder}</span>
                        {item.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontVariantNumeric: 'tabular-nums' }}>
                        {item.cards} cartes · {item.sheets} planches A4 · {item.sizeLabel}
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      style={{
                        flexShrink: 0,
                        fontSize: 12,
                        fontWeight: 700,
                        color: theme.accent
                      }}
                    >
                      ↓ PDF
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <p style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', marginTop: 8, lineHeight: 1.45 }}>
            Imprimer en A4 à l&apos;échelle 100&nbsp;% (sans ajustement). Meltan (H) et Hisui (J) n&apos;ont aucune case vide interne.
          </p>
        </section>

        {/* Theme select */}
        <section style={{
          background: 'var(--surface-1, rgba(255,255,255,.05))',
          borderRadius: 12,
          border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
          marginBottom: 14,
          padding: '14px'
        }}>
          <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 }}>
            Thème Visuel
          </h2>
          <div role="group" aria-label="Sélection du thème" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {Object.entries(themes).map(([k, t]) => {
              const on = themeKey === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setThemeKey(k)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    padding: '11px 12px',
                    minHeight: 44,
                    borderRadius: 9,
                    border: on ? `1.5px solid ${t.accent}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    background: on ? hexToRgba(t.accent, 0.16) : 'rgba(255,255,255,.04)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    textAlign: 'left'
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: t.accent,
                      flexShrink: 0
                    }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 600, color: on ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))' }}>
                    {t.name}
                  </span>
                  {on && <span style={{ marginLeft: 'auto', fontSize: 12, color: t.accent, fontWeight: 700 }}>✓</span>}
                </button>
              );
            })}
          </div>
        </section>

        {/* PWA Updates Panel */}
        <section style={{
          background: 'var(--surface-1, rgba(255,255,255,.05))',
          borderRadius: 12,
          border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
          marginBottom: 14,
          padding: '14px'
        }}>
          <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 }}>
            Mise à jour (PWA)
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.76))' }}>Version installée</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>
                v{CHANGELOG[0]?.version || '3.0.0'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.76))' }}>État</span>
              <span style={{
                fontSize: 13,
                fontWeight: 700,
                color: isOffline ? '#f87171' : (hasUpdate ? theme.accent : '#4ade80'),
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}>
                <span aria-hidden="true" style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: isOffline ? '#ef4444' : (hasUpdate ? theme.accent : '#22c55e'),
                  display: 'inline-block'
                }} />
                {isOffline ? 'Hors ligne' : (hasUpdate ? 'Mise à jour prête' : 'À jour')}
              </span>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
              Dernière vérification : {formatLastCheck(lastCheck)}
            </div>
          </div>

          {updateMsg && (
            <div
              role="status"
              aria-live="polite"
              style={{
                marginBottom: 10,
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                background: updateMsg.kind === 'error' ? 'var(--danger-bg, rgba(239,68,68,.14))' : 'var(--surface-2, rgba(255,255,255,.09))',
                border: `1px solid ${updateMsg.kind === 'error' ? 'var(--danger-border, rgba(239,68,68,.42))' : 'var(--border-subtle, rgba(255,255,255,.14))'}`,
                color: '#fff'
              }}
            >
              {updateMsg.text}
            </div>
          )}

          {hasUpdate ? (
            <button
              type="button"
              onClick={handleInstallUpdate}
              style={{
                width: '100%',
                padding: '11px 12px',
                minHeight: 44,
                borderRadius: 10,
                border: 'none',
                background: theme.accent,
                color: theme.accentFg || '#0a0a0f',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 700,
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}
            >
              ✨ Installer la mise à jour
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={checking || isOffline}
              style={{
                width: '100%',
                padding: '11px 12px',
                minHeight: 44,
                borderRadius: 10,
                border: '1px solid var(--border-subtle, rgba(255,255,255,.14))',
                background: 'rgba(255,255,255,.05)',
                color: (checking || isOffline) ? 'var(--text-muted, rgba(255,255,255,.45))' : '#fff',
                cursor: (checking || isOffline) ? 'not-allowed' : 'pointer',
                fontSize: 13,
                fontWeight: 600,
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}
            >
              {checking ? '🔄 Vérification...' : '🔍 Rechercher une mise à jour'}
            </button>
          )}

          {/* Changelog collapsible */}
          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              aria-expanded={showChangelog}
              onClick={() => setShowChangelog(v => !v)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '8px 0',
                minHeight: 40,
                fontFamily: 'inherit'
              }}
            >
              <span style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.78))', fontWeight: 600 }}>
                Nouveautés &amp; Changelog
              </span>
              <span
                aria-hidden="true"
                style={{
                  fontSize: 14,
                  color: 'var(--text-muted, rgba(255,255,255,.62))',
                  transition: 'transform 0.2s',
                  display: 'inline-block',
                  transform: showChangelog ? 'rotate(180deg)' : 'rotate(0deg)'
                }}
              >
                ▾
              </span>
            </button>

            {showChangelog && (
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {CHANGELOG.map((entry, ei) => (
                  <div
                    key={entry.version}
                    style={{
                      borderRadius: 10,
                      background: ei === 0 ? hexToRgba(theme.accent, 0.08) : 'rgba(255,255,255,.03)',
                      border: `1px solid ${ei === 0 ? hexToRgba(theme.accent, 0.28) : 'var(--border-subtle, rgba(255,255,255,.09))'}`,
                      padding: '10px 12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                      <span style={{
                        fontSize: 12,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                        color: ei === 0 ? theme.accent : 'var(--text-secondary, rgba(255,255,255,.76))'
                      }}>
                        v{entry.version}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>
                        {entry.title}
                      </span>
                      <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                        {entry.date}
                      </span>
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {entry.items.map((item, ii) => (
                        <li key={ii} style={{ fontSize: 12, color: 'var(--text-secondary, rgba(255,255,255,.76))', lineHeight: 1.45 }}>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Native PWA Install Panel (Android / Desktop Chrome / Edge) */}
        {installPrompt && !isStandalone && (
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 12,
            border: `1px solid ${hexToRgba(theme.accent, 0.4)}`,
            marginBottom: 14,
            padding: '14px'
          }}>
            <h2 style={{ fontSize: 11, color: theme.accent, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8 }}>
              Installer l&apos;application (PWA)
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.78))', lineHeight: 1.5, marginBottom: 12 }}>
              Installez PokéClasseur sur votre appareil pour l&apos;ouvrir en plein écran et l&apos;utiliser hors-ligne.
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await installPrompt.prompt();
                  await installPrompt.userChoice;
                } finally {
                  onInstallPromptClear?.();
                }
              }}
              className="interactive-card"
              style={{
                width: '100%',
                padding: '11px 14px',
                minHeight: 44,
                borderRadius: 10,
                border: 'none',
                background: theme.accent,
                color: theme.accentFg || '#0a0a0f',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 700,
                fontFamily: 'inherit'
              }}
            >
              📲 Installer PokéClasseur
            </button>
          </section>
        )}

        {/* iOS Installation Panel */}
        {isIOS && !isStandalone && (
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 12,
            border: `1px solid ${hexToRgba(theme.accent, 0.4)}`,
            marginBottom: 14,
            padding: '14px'
          }}>
            <h2 style={{ fontSize: 11, color: theme.accent, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8 }}>
              Installer sur iPhone / iPad
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.78))', lineHeight: 1.5, marginBottom: 10 }}>
              Ajoutez l&apos;application sur votre écran d&apos;accueil pour l&apos;utiliser en plein écran :
            </p>
            <ol style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#fff' }}>
              <li>Appuyez sur <strong>Partager</strong> en bas de Safari.</li>
              <li>Sélectionnez <strong>Sur l&apos;écran d&apos;accueil</strong>.</li>
              <li>Appuyez sur <strong>Ajouter</strong> en haut à droite.</li>
            </ol>
          </section>
        )}

        {/* Recalculate button */}
        <button
          type="button"
          onClick={handleApply}
          className="interactive-card"
          style={{
            width: '100%',
            padding: 15,
            minHeight: 48,
            borderRadius: 12,
            border: 'none',
            background: okk ? '#22c55e' : theme.accent,
            color: okk ? '#0a0a0f' : (theme.accentFg || '#0a0a0f'),
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 700,
            fontFamily: 'inherit',
            transition: 'background 0.2s',
            marginBottom: 10
          }}
        >
          {okk ? '✓ Placement recalculé !' : '🔄 Recalculer le placement'}
        </button>

        {/* Replay Tour Button */}
        <button
          type="button"
          onClick={onReplayTour}
          className="interactive-card"
          style={{
            width: '100%',
            padding: 15,
            minHeight: 48,
            borderRadius: 12,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.14))',
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            color: '#fff',
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 600,
            fontFamily: 'inherit',
            marginBottom: 10
          }}
        >
          ✨ Rejouer le guide d&apos;accueil
        </button>

        {/* Destructive Reset button (danger semantic color) */}
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="interactive-card"
          style={{
            width: '100%',
            padding: 15,
            minHeight: 48,
            borderRadius: 12,
            border: '1px solid var(--danger-border, rgba(239, 68, 68, 0.45))',
            background: 'var(--danger-bg, rgba(239, 68, 68, 0.14))',
            color: '#fca5a5',
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 700,
            fontFamily: 'inherit',
            marginBottom: 18
          }}
        >
          ⚠️ Réinitialiser l&apos;application
        </button>

        {/* Crédits & À propos */}
        <section
          aria-label="Crédits et liens du créateur"
          style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 12,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
            padding: '14px',
            marginBottom: 24
          }}
        >
          <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 }}>
            Crédits &amp; À propos
          </h2>

          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', lineHeight: 1.3 }}>
              Créé par{' '}
              <a
                href="https://alexandre-enouf.fr/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: theme.accent, textDecoration: 'none' }}
              >
                Alexandre Enouf
              </a>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary, rgba(255,255,255,.76))', marginTop: 3, lineHeight: 1.45 }}>
              Développeur produit &amp; Builder IA · Paris, France
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {[
              { label: '🌐 Portfolio', href: 'https://alexandre-enouf.fr/' },
              { label: '⚡ Lab & Projets', href: 'https://alexandre-enouf.fr/#lab' },
              { label: '📖 Blog', href: 'https://alexandre-enouf.fr/blog/' },
              { label: '📦 Dépôt GitHub', href: 'https://github.com/Boblebol/pokebinder' },
              { label: 'GitHub', href: 'https://github.com/Boblebol' },
              { label: 'LinkedIn', href: 'https://www.linkedin.com/in/alexandreenouf-47834990' },
              { label: '✉️ Contact', href: 'mailto:alexandre.enouf@gmail.com' }
            ].map((item) => {
              const isExternal = item.href.startsWith('http');
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="interactive-card"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '7px 11px',
                    minHeight: 34,
                    borderRadius: 9,
                    background: 'var(--surface-2, rgba(255,255,255,.08))',
                    border: '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    textDecoration: 'none'
                  }}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          <p style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', lineHeight: 1.5 }}>
            Projet open-source (licence MIT). Pokémon et ses marques associées appartiennent à Nintendo, Game Freak et The Pokémon Company.
          </p>
        </section>
      </div>

      {/* Accessible iOS Bottom Sheet (Vaul style) for Reset Confirmation */}
      {resetSheet.mounted && (
        <div
          ref={sheetBackdropRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="ios-sheet-backdrop"
          data-phase={resetSheet.phase}
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            ref={sheetRef}
            {...sheetHandlers}
            className="ios-sheet-panel"
            data-phase={resetSheet.phase}
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--bg-elevated, #12121a)',
              borderTop: '1px solid var(--danger-border, rgba(239, 68, 68, 0.45))',
              borderLeft: '1px solid var(--border-subtle, rgba(255,255,255,.1))',
              borderRight: '1px solid var(--border-subtle, rgba(255,255,255,.1))',
              padding: '10px 20px calc(22px + env(safe-area-inset-bottom))',
              boxShadow: '0 -16px 48px rgba(0, 0, 0, 0.72)'
            }}
          >
            {/* iOS Grabber Pill */}
            <div
              aria-hidden="true"
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                background: 'rgba(255, 255, 255, 0.26)',
                margin: '0 auto 16px'
              }}
            />
            <h2 id="reset-dialog-title" style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
              Réinitialiser PokéClasseur ?
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.76))', lineHeight: 1.5, marginBottom: 20 }}>
              Cette action efface toute votre collection, vos réglages de classeurs et votre thème local. Pensez à exporter votre sauvegarde JSON avant de continuer.
            </p>
            <div data-no-swipe="true" style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="interactive-card"
                style={{
                  flex: 1,
                  padding: '12px 12px',
                  minHeight: 46,
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle, rgba(255,255,255,.16))',
                  background: 'var(--surface-2, rgba(255,255,255,.08))',
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="interactive-card"
                style={{
                  flex: 1,
                  padding: '12px 12px',
                  minHeight: 46,
                  borderRadius: 12,
                  border: 'none',
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                Tout effacer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
