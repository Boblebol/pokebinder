import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import TabBar from './components/TabBar.jsx';
import PokedexScreen from './screens/PokedexScreen.jsx';
import ProductTour, { TOUR_STEPS } from './components/ProductTour.jsx';
import { INITCOL, BCFG, PLIST, BADGES, ACHIEVEMENTS } from './data/index.js';
import { computeSnap } from './utils/binder.js';
import { hexToRgba } from './utils/color.js';
import { isBadgeUnlocked } from './utils/progression.js';
import {
  safeStorageGet,
  safeStorageSet,
  safeStorageRemove,
  loadStoredCollection,
  loadStoredBcfg
} from './utils/storage.js';
import { getBadgeImageUrl, getTrainerAvatarUrl, PROFESSOR_MAP, TRAINER_PLACEHOLDER } from './utils/assets.js';

const SuccesScreen = lazy(() => import('./screens/SuccesScreen.jsx'));
const BindersScreen = lazy(() => import('./screens/BindersScreen.jsx'));
const DashboardScreen = lazy(() => import('./screens/DashboardScreen.jsx'));
const SettingsScreen = lazy(() => import('./screens/SettingsScreen.jsx'));

const THEMES = {
  shadow: {
    name: 'Shadow',
    accent: '#ff4d6d',
    accentFg: '#0a0a0f',
    bg: '#0a0a0f',
    bgElevated: '#12121a'
  },
  midnight: {
    name: 'Midnight',
    accent: '#4cc9f0',
    accentFg: '#0a0a0f',
    bg: '#050810',
    bgElevated: '#0d1322'
  },
  ember: {
    name: 'Ember',
    accent: '#ff9f1c',
    accentFg: '#0a0a0f',
    bg: '#100a08',
    bgElevated: '#1c120d'
  }
};

function ScreenFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted, rgba(255,255,255,.62))',
        fontSize: 13,
        fontWeight: 600
      }}
    >
      Chargement...
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('pokedex');
  const [swReg, setSwReg] = useState(null);
  const [showUpdate, setShowUpdate] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [tourStep, setTourStep] = useState(null);
  const [resetVersion, setResetVersion] = useState(0);

  // Queued Achievement / Badge Unlock Toasts
  const [toastQueue, setToastQueue] = useState([]);
  const [succesBadgeId, setSuccesBadgeId] = useState(null);
  const [succesCatFilter, setSuccesCatFilter] = useState(null);
  const [succesDexMode, setSuccesDexMode] = useState(null);
  const [succesRTab, setSuccesRTab] = useState(null);
  const prevUnlocksRef = useRef({ badges: new Set(), achievements: new Set(), isInitialized: false });

  // 1. Persistent Collection State (validated)
  const [col, setCol] = useState(() => loadStoredCollection());
  const colRef = useRef(col);

  useEffect(() => {
    colRef.current = col;
    const timer = setTimeout(() => {
      safeStorageSet('pokeclasseur_collection', JSON.stringify(col));
    }, 250);
    return () => clearTimeout(timer);
  }, [col]);

  // Flush pending collection on page hide / unload so no rapid click is lost
  useEffect(() => {
    const flush = () => {
      safeStorageSet('pokeclasseur_collection', JSON.stringify(colRef.current));
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // 2. Persistent Binder Layout Configuration (sanitized & merged with defaults)
  const [bcfg, setBcfg] = useState(() => {
    const loaded = loadStoredBcfg();
    if (loaded.pagesPerBinder < 11) {
      return { ...loaded, pagesPerBinder: 11 };
    }
    return loaded;
  });

  useEffect(() => {
    safeStorageSet('pokeclasseur_bcfg', JSON.stringify(bcfg));
  }, [bcfg]);

  // 3. Persistent Theme Config
  const [tk, setTk] = useState(() => {
    const saved = safeStorageGet('pokeclasseur_theme', 'shadow');
    return THEMES[saved] ? saved : 'shadow';
  });

  useEffect(() => {
    safeStorageSet('pokeclasseur_theme', tk);
    const bg = (THEMES[tk] || THEMES.shadow).bg;
    document.documentElement.style.background = bg;
    document.body.style.background = bg;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', bg);
    }
  }, [tk]);

  // Capture Android / Desktop PWA install prompt
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onAppInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const theme = THEMES[tk] || THEMES.shadow;

  // 4. Reactive Placement Snapping calculations
  const snap = useMemo(() => computeSnap(PLIST, bcfg.familyRule, bcfg), [bcfg]);

  const getLoc = useCallback((id) => {
    return snap[id] || { classeur: '?', classeurIdx: 0, volume: 1, page: 1, side: 'Recto', row: 1, col: 1, regionName: '?' };
  }, [snap]);

  const handleReset = useCallback(() => {
    safeStorageRemove('pokeclasseur_collection');
    safeStorageRemove('pokeclasseur_bcfg');
    safeStorageRemove('pokeclasseur_theme');
    safeStorageRemove('pokeclasseur_tour_completed');

    setCol({ ...INITCOL });
    setBcfg({ ...BCFG });
    setTk('shadow');
    setResetVersion(v => v + 1);
    setToastQueue([]);
    setTab('pokedex');
    setTourStep(0);
  }, []);

  // 4b. Product Tour auto-trigger for empty collections
  const isColEmpty = useMemo(() => Object.values(col).every(v => v === null), [col]);

  useEffect(() => {
    const tourCompleted = safeStorageGet('pokeclasseur_tour_completed') === 'true';
    if (isColEmpty && !tourCompleted && tourStep === null) {
      const timer = setTimeout(() => {
        setTourStep(0);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [isColEmpty, tourStep]);

  const handleTourStepChange = useCallback((nextStep) => {
    setTourStep(nextStep);
    if (nextStep !== null && TOUR_STEPS[nextStep]) {
      setTab(TOUR_STEPS[nextStep].tab);
    }
  }, []);

  // PWA Service Worker Registration & Update Detection (with proper cleanup)
  useEffect(() => {
    if (!('serviceWorker' in navigator) || window.location.host.includes('localhost')) {
      return;
    }

    let refreshing = false;
    const onControllerChange = () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker.register('/sw.js')
      .then((reg) => {
        setSwReg(reg);
        safeStorageSet('pokeclasseur_last_update_check', new Date().toISOString());

        if (reg.waiting) {
          setShowUpdate(true);
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setShowUpdate(true);
              }
            });
          }
        });
      })
      .catch((err) => console.error('PWA service worker registration failed:', err));

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  // Detect badge & achievement unlocks (debounced, checks all encounters, queues all simultaneous unlocks)
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentBadges = new Set(
        BADGES.filter((b) => isBadgeUnlocked(b, col)).map((b) => b.id)
      );
      const currentAchs = new Set(
        ACHIEVEMENTS.filter((a) => a.check(col)).map((a) => a.id)
      );

      if (!prevUnlocksRef.current.isInitialized) {
        prevUnlocksRef.current = {
          badges: currentBadges,
          achievements: currentAchs,
          isInitialized: true
        };
        return;
      }

      const newlyUnlockedToasts = [];

      for (const badgeId of currentBadges) {
        if (!prevUnlocksRef.current.badges.has(badgeId)) {
          const badgeObj = BADGES.find((b) => b.id === badgeId);
          if (badgeObj) {
            newlyUnlockedToasts.push({
              type: 'badge',
              id: `badge-${badgeId}`,
              title: 'Badge Débloqué !',
              subtitle: `${badgeObj.badgeName || 'Badge'} · ${badgeObj.name}`,
              icon: '🏅',
              imageUrl: getTrainerAvatarUrl(badgeObj.name, badgeObj.id),
              badgeImageUrl: badgeObj.badgeName ? getBadgeImageUrl(badgeObj.badgeName) : null,
              color: badgeObj.bc || theme.accent,
              badge: badgeObj
            });
          }
        }
      }

      for (const achId of currentAchs) {
        if (!prevUnlocksRef.current.achievements.has(achId)) {
          const achObj = ACHIEVEMENTS.find((a) => a.id === achId);
          if (achObj) {
            const profKey = PROFESSOR_MAP[achId];
            newlyUnlockedToasts.push({
              type: 'achievement',
              id: `ach-${achId}`,
              title: 'Succès Débloqué !',
              subtitle: achObj.label,
              icon: achObj.icon || '🏆',
              imageUrl: profKey ? `https://play.pokemonshowdown.com/sprites/trainers/${profKey}.png` : null,
              color: achObj.color || '#fbbf24',
              achievement: achObj
            });
          }
        }
      }

      if (newlyUnlockedToasts.length > 0) {
        setToastQueue(q => [...q, ...newlyUnlockedToasts]);
      }

      prevUnlocksRef.current = {
        badges: currentBadges,
        achievements: currentAchs,
        isInitialized: true
      };
    }, 180);

    return () => clearTimeout(timer);
  }, [col, theme.accent]);

  const activeToast = toastQueue[0] || null;

  const dismissCurrentToast = useCallback(() => {
    setToastQueue(q => q.slice(1));
  }, []);

  // Toast Auto-Dismiss Timer (advances queue)
  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(dismissCurrentToast, 4800);
    return () => clearTimeout(timer);
  }, [activeToast, dismissCurrentToast]);

  // Periodically check for updates if service worker is active
  useEffect(() => {
    if (!swReg) return;
    const runUpdate = () => {
      swReg.update()
        .then(() => {
          safeStorageSet('pokeclasseur_last_update_check', new Date().toISOString());
        })
        .catch(() => {});
    };
    const interval = setInterval(runUpdate, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [swReg]);

  const clearInitialSelectedBadge = useCallback(() => {
    setSuccesBadgeId(null);
  }, []);

  const clearInitialFilter = useCallback(() => {
    setSuccesCatFilter(null);
    setSuccesDexMode(null);
    setSuccesRTab(null);
  }, []);

  const handleNavigateToSucces = useCallback(({ catFilter, dexMode, rTab }) => {
    setSuccesCatFilter(catFilter || null);
    setSuccesDexMode(dexMode || null);
    setSuccesRTab(rTab || null);
    setTab('succes');
  }, []);

  const handleReplayTour = useCallback(() => {
    handleTourStepChange(0);
  }, [handleTourStepChange]);

  const shellVars = {
    '--bg': theme.bg,
    '--bg-elevated': theme.bgElevated,
    '--accent': theme.accent,
    '--accent-fg': theme.accentFg,
    background: theme.bg
  };

  return (
    <div className="app-shell dev" style={shellVars}>
      {/* Dedicated iOS status bar safe-area strip (0px outside notched standalone PWA) */}
      <div className="pwa-status-bar" aria-hidden="true" />

      {/* Main Screens Container */}
      <main style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
        {tab === 'pokedex' && (
          <PokedexScreen col={col} setCol={setCol} theme={theme} getLoc={getLoc} />
        )}
        {tab !== 'pokedex' && (
          <Suspense fallback={<ScreenFallback />}>
            {tab === 'succes' && (
              <SuccesScreen
                col={col}
                theme={theme}
                initialSelectedBadgeId={succesBadgeId}
                onClearInitialSelectedBadge={clearInitialSelectedBadge}
                initialCatFilter={succesCatFilter}
                initialDexMode={succesDexMode}
                initialRTab={succesRTab}
                onClearInitialFilter={clearInitialFilter}
              />
            )}
            {tab === 'binders' && (
              <BindersScreen col={col} setCol={setCol} bcfg={bcfg} theme={theme} getLoc={getLoc} />
            )}
            {tab === 'dashboard' && (
              <DashboardScreen
                col={col}
                setCol={setCol}
                theme={theme}
                onNavigateToSucces={handleNavigateToSucces}
              />
            )}
            {tab === 'settings' && (
              <SettingsScreen
                key={resetVersion}
                bcfg={bcfg}
                setBcfg={setBcfg}
                theme={theme}
                themeKey={tk}
                setThemeKey={setTk}
                themes={THEMES}
                onReset={handleReset}
                swReg={swReg}
                showUpdate={showUpdate}
                installPrompt={installPrompt}
                onInstallPromptClear={() => setInstallPrompt(null)}
                onReplayTour={handleReplayTour}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Bottom Tab Navigation Bar */}
      <TabBar tab={tab} setTab={setTab} accent={theme.accent} />

      {/* PWA Update Banner */}
      {showUpdate && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'absolute',
            bottom: 'calc(74px + env(safe-area-inset-bottom))',
            left: 14,
            right: 14,
            background: 'var(--bg-elevated, #12121a)',
            border: `1.5px solid ${hexToRgba(theme.accent, 0.45)}`,
            borderRadius: 14,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            boxShadow: '0 10px 32px rgba(0, 0, 0, 0.65)',
            zIndex: 1000,
            animation: 'updateBannerSlideUp 0.3s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span aria-hidden="true" style={{ fontSize: 18 }}>✨</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: '#fff', fontSize: 13, fontWeight: 700 }}>
                Mise à jour disponible !
              </div>
              <div style={{ color: 'var(--text-secondary, rgba(255, 255, 255, 0.72))', fontSize: 11, marginTop: 2 }}>
                Nouvelle version prête à installer.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => {
                if (swReg && swReg.waiting) {
                  swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
                } else {
                  window.location.reload();
                }
              }}
              className="interactive-card"
              style={{
                background: theme.accent,
                border: 'none',
                color: theme.accentFg,
                padding: '8px 14px',
                minHeight: 36,
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              Installer
            </button>
            <button
              type="button"
              aria-label="Fermer la notification de mise à jour"
              onClick={() => setShowUpdate(false)}
              style={{
                background: 'var(--surface-2, rgba(255,255,255,.09))',
                border: 'none',
                color: '#fff',
                width: 34,
                height: 34,
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: 13,
                fontFamily: 'inherit'
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Achievement / Badge Unlock Toast (Queued + aria-live) */}
      <div aria-live="polite" aria-atomic="true">
        {activeToast && (
          <div
            key={activeToast.id}
            role="status"
            style={{
              position: 'absolute',
              top: 'calc(env(safe-area-inset-top, 0px) + 28px)',
              left: 14,
              right: 14,
              background: 'var(--bg-elevated, #12121a)',
              border: `1.5px solid ${hexToRgba(activeToast.color, 0.55)}`,
              borderRadius: 14,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              boxShadow: '0 10px 32px rgba(0, 0, 0, 0.65)',
              zIndex: 2000,
              animation: 'toastSlideDown 0.3s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: hexToRgba(activeToast.color, 0.18),
                border: `2px solid ${hexToRgba(activeToast.color, 0.55)}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                flexShrink: 0,
                overflow: 'hidden'
              }}>
                {activeToast.imageUrl ? (
                  <img
                    src={activeToast.imageUrl}
                    alt=""
                    width={40}
                    height={40}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = TRAINER_PLACEHOLDER;
                    }}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  activeToast.icon
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: '#fff', fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase' }}>
                  {activeToast.title}
                  {toastQueue.length > 1 && (
                    <span style={{ marginLeft: 6, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                      (+{toastQueue.length - 1})
                    </span>
                  )}
                </div>
                <div style={{
                  color: 'var(--text-secondary, rgba(255,255,255,.84))',
                  fontSize: 13,
                  fontWeight: 600,
                  marginTop: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  {activeToast.badgeImageUrl && (
                    <img
                      src={activeToast.badgeImageUrl}
                      alt=""
                      width={16}
                      height={16}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.style.display = 'none';
                      }}
                      style={{ width: 16, height: 16, objectFit: 'contain', flexShrink: 0 }}
                    />
                  )}
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {activeToast.subtitle}
                  </span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => {
                  if (activeToast.type === 'badge') {
                    setSuccesBadgeId(activeToast.badge.id);
                  }
                  setTab('succes');
                  dismissCurrentToast();
                }}
                style={{
                  background: theme.accent,
                  border: 'none',
                  color: theme.accentFg,
                  padding: '8px 12px',
                  minHeight: 34,
                  borderRadius: 9,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  whiteSpace: 'nowrap'
                }}
              >
                Voir
              </button>
              <button
                type="button"
                aria-label="Fermer la notification"
                onClick={dismissCurrentToast}
                style={{
                  background: 'var(--surface-2, rgba(255, 255, 255, 0.09))',
                  border: 'none',
                  color: '#fff',
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontFamily: 'inherit'
                }}
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Guided Onboarding Product Tour */}
      {tourStep !== null && (
        <ProductTour
          step={tourStep}
          onNext={() => {
            if (tourStep < TOUR_STEPS.length - 1) {
              handleTourStepChange(tourStep + 1);
            } else {
              safeStorageSet('pokeclasseur_tour_completed', 'true');
              handleTourStepChange(null);
            }
          }}
          onPrev={() => {
            if (tourStep > 0) {
              handleTourStepChange(tourStep - 1);
            }
          }}
          onClose={() => {
            safeStorageSet('pokeclasseur_tour_completed', 'true');
            handleTourStepChange(null);
          }}
          theme={theme}
        />
      )}
    </div>
  );
}
