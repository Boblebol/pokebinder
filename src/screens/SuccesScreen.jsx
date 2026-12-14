import { useState, useMemo, useEffect, useRef } from 'react';
import PkImg from '../components/PkImg.jsx';
import { BADGES } from '../data/badges.js';
import { ACHIEVEMENTS, PKM, STATS, TYPE_COLORS, STATUS_CONFIG } from '../data/index.js';
import { hexToRgba } from '../utils/color.js';
import { usePresence } from '../hooks/usePresence.js';
import { useSwipeDismiss } from '../hooks/useSwipeDismiss.js';
import { getBadgeImageUrl, getTrainerAvatarUrl, PROFESSOR_MAP, TRAINER_PLACEHOLDER, BADGE_PLACEHOLDER } from '../utils/assets.js';
import { isBadgeUnlocked, getBadgeCategory, getAchievementCategory, getBadgeRegionKeys } from '../utils/progression.js';

// ── Config régions ─────────────────────────────────────────────────────────
const REGION_LABELS = {
  kanto:  { l: '🔴 Kanto',   order: 1 },
  gs:     { l: '⭐ Johto',   order: 2 },
  rs:     { l: '💚 Hoenn',   order: 3 },
  dp:     { l: '❄️ Sinnoh',  order: 4 },
  bw:     { l: '⛰️ Unys',    order: 5 },
  b2w2:   { l: '⛰️ Unys 2',  order: 6 },
  xy:     { l: '⚜️ Kalos',   order: 7 },
  sm:     { l: '☀️ Alola',   order: 8 },
  swsh:   { l: '🛡️ Galar',   order: 9 },
  sv:     { l: '🍊 Paldea',  order: 10 },
};

const STAT_LABELS = ['PV', 'Atk', 'Déf', 'Atq.S', 'Déf.S', 'Vit'];

const CATEGORY_FILTERS = [
  { k: 'all',          l: 'Tout',           c: '#ffffff' },
  { k: 'starter',      l: '🌱 Starters',    c: '#4ade80' },
  { k: 'arene',        l: '🏅 Arènes',      c: '#38bdf8' },
  { k: 'conseil 4',    l: '⚔️ Conseil 4',   c: '#a78bfa' },
  { k: 'maitre ligue', l: '👑 Ligue/Maître', c: '#fbbf24' },
  { k: 'prof',         l: '🎓 Professeur',  c: '#f472b6' },
  { k: 'pokedex',      l: '📖 Pokédex',     c: '#fb923c' },
  { k: 'maitrise',     l: '🥋 Maîtrises',   c: '#c4b5fd' },
  { k: 'special',      l: '🌟 Spéciaux',    c: '#a78bfa' },
];

// ── Utilitaire unlock d'une rencontre ──────────────────────────────────────
function encUnlock(enc, col) {
  const ids = [...new Set((enc?.team || []).map(m => m.id).filter(Boolean))];
  const owned = ids.filter(id => col[id] === 'rangé' || col[id] === 'en main').length;
  return { ids, owned, isComplete: ids.length > 0 && owned === ids.length };
}

// ── Vue détail badge ───────────────────────────────────────────────────────
function BadgeDetail({ badge, col, theme, onBack, phase = 'entered' }) {
  const [encIdx, setEncIdx] = useState(0);
  const backBtnRef = useRef(null);
  const backdropRef = useRef(null);
  const { targetRef, handlers } = useSwipeDismiss({
    direction: 'right',
    edgeZone: 36,
    onDismiss: onBack,
    backdropRef
  });

  useEffect(() => {
    backBtnRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  const enc = badge.encounters[encIdx] || badge.encounters[0];
  const { ids, owned, isComplete } = encUnlock(enc, col);
  const bc = badge.bc;

  const trainerImgUrl = getTrainerAvatarUrl(badge.name, badge.id);
  const badgeImgUrl = badge.badgeName ? getBadgeImageUrl(badge.badgeName) : null;

  return (
    <>
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="ios-push-backdrop"
        data-phase={phase}
      />
      <div
        ref={targetRef}
        {...handlers}
        role="dialog"
        aria-modal="true"
        aria-label={`Détail du badge ${badge.name}`}
        className="ios-push-screen scroll-region"
        data-phase={phase}
        style={{
          overflow: 'auto',
          background: theme.bg
        }}
      >
      {/* Fond halo centré sans coupure en haut */}
      <div style={{
        background: `radial-gradient(ellipse 75% 42% at 50% 24%, ${hexToRgba(bc, 0.2)}, transparent 75%)`,
        padding: '14px 16px 20px'
      }}>
        <button
          ref={backBtnRef}
          type="button"
          onClick={onBack}
          style={{
            background: 'var(--surface-2, rgba(255,255,255,.1))',
            border: '1px solid var(--border-subtle, rgba(255,255,255,.14))',
            color: '#fff',
            borderRadius: 20,
            padding: '8px 16px',
            minHeight: 40,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            fontFamily: 'inherit'
          }}
        >
          ← Succès
        </button>

        {/* En-tête dresseur */}
        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: isComplete
              ? `linear-gradient(135deg, ${hexToRgba(bc, 0.20)}, ${hexToRgba(bc, 0.08)})`
              : 'var(--surface-1, rgba(255,255,255,.05))',
            border: `2px solid ${isComplete ? hexToRgba(bc, 0.65) : 'rgba(255,255,255,.16)'}`,
            margin: '0 auto 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            overflow: 'hidden'
          }}>
            <img
              src={trainerImgUrl}
              alt={badge.name}
              width={80}
              height={80}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = TRAINER_PLACEHOLDER;
              }}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: isComplete ? 'none' : 'grayscale(100%) opacity(.38)'
              }}
            />
          </div>

          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#fff' }}>
            {badge.name}
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary, rgba(255,255,255,.72))', marginTop: 4 }}>
            {badge.role}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted, rgba(255,255,255,.58))', marginTop: 2 }}>
            📍 {badge.city} · {badge.place}
          </div>

          {badge.history && (
            <p style={{
              color: 'var(--text-secondary, rgba(255,255,255,.74))',
              fontSize: 13,
              lineHeight: 1.55,
              margin: '14px auto 0',
              maxWidth: 360,
              padding: '12px 14px',
              background: 'var(--surface-1, rgba(255,255,255,.05))',
              borderRadius: 12,
              border: `1px solid ${hexToRgba(bc, 0.28)}`,
              textAlign: 'left'
            }}>
              {badge.history}
            </p>
          )}
        </div>

        {/* Indicateur badge */}
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 10,
            background: isComplete ? hexToRgba(bc, 0.18) : 'var(--surface-1, rgba(255,255,255,.06))',
            border: `1px solid ${isComplete ? hexToRgba(bc, 0.45) : 'rgba(255,255,255,.14)'}`,
            borderRadius: 24, padding: '10px 18px'
          }}>
            <img
              src={badgeImgUrl || trainerImgUrl}
              alt=""
              width={28}
              height={28}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = BADGE_PLACEHOLDER;
              }}
              style={{
                width: 28,
                height: 28,
                objectFit: 'contain',
                filter: isComplete ? 'none' : 'grayscale(100%) opacity(.38)'
              }}
            />
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: isComplete ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.72))' }}>
                {badge.badgeName || badge.role}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.58))' }}>
                {isComplete ? '✓ Débloqué' : `${owned}/${ids.length} Pokémon possédés`}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: '0 14px calc(28px + env(safe-area-inset-bottom))' }}>
        {/* Sélecteur de rencontre */}
        {badge.encounters.length > 1 && (
          <div style={{ display: 'flex', gap: 6, marginBottom: 14, overflowX: 'auto' }}>
            {badge.encounters.map((e, i) => {
              const active = encIdx === i;
              return (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setEncIdx(i)}
                  style={{
                    padding: '8px 14px',
                    minHeight: 36,
                    borderRadius: 8,
                    border: active ? `1px solid ${theme.accent}` : '1px solid rgba(255,255,255,.14)',
                    flexShrink: 0,
                    background: active ? theme.accent : 'var(--surface-1, rgba(255,255,255,.06))',
                    color: active ? (theme.accentFg || '#0a0a0f') : 'var(--text-secondary, rgba(255,255,255,.72))',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: 'inherit'
                  }}
                >
                  {e.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Étiquette équipe */}
        <h3 style={{
          fontSize: 12,
          color: 'var(--text-muted, rgba(255,255,255,.6))',
          fontWeight: 700,
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          marginBottom: 12
        }}>
          Équipe du dresseur
        </h3>

        {/* Grille pokémon lisible 2 colonnes */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))', gap: 10 }}>
          {(enc?.team || []).map((member, i) => {
            const p = PKM[member.id];
            if (!p) return null;
            const s = col[member.id];
            const iok = s === 'rangé' || s === 'en main';
            const stCfg = STATUS_CONFIG[s] || STATUS_CONFIG.manquant;
            const tc = TYPE_COLORS[p.types[0]] || '#888888';
            const st = STATS[member.id];

            return (
              <div
                key={`${member.id}-${i}`}
                className={isComplete ? '' : 'blur-locked'}
                aria-hidden={!isComplete || undefined}
                style={{
                  background: 'var(--surface-1, rgba(255,255,255,.05))',
                  borderRadius: 12,
                  padding: '12px 10px',
                  textAlign: 'center',
                  border: `1px solid ${isComplete ? hexToRgba(tc, 0.35) : 'rgba(255,255,255,.08)'}`,
                  opacity: isComplete ? 1 : 0.42,
                  position: 'relative'
                }}
              >
                {iok && isComplete && (
                  <div
                    title={stCfg.label}
                    style={{
                      position: 'absolute', top: 8, right: 8,
                      minWidth: 20, height: 20, borderRadius: 10,
                      padding: '0 5px',
                      background: stCfg.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, color: '#0a0a0f', fontWeight: 800
                    }}
                  >
                    {stCfg.icon}
                  </div>
                )}

                <PkImg p={p} sz={56} />
                <div style={{ fontSize: 13, color: '#fff', fontWeight: 700, marginTop: 6, lineHeight: 1.25 }}>
                  {p.name}
                </div>
                <div style={{
                  fontSize: 11,
                  color: 'var(--text-muted, rgba(255,255,255,.6))',
                  marginBottom: 8,
                  fontVariantNumeric: 'tabular-nums'
                }}>
                  Niv. {member.level}
                </div>

                {/* Barres de stats lisibles */}
                {st && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
                    {STAT_LABELS.map((lbl, idx) => (
                      <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted, rgba(255,255,255,.6))', width: 32, textAlign: 'right', flexShrink: 0 }}>
                          {lbl}
                        </span>
                        <div style={{ flex: 1, height: 5, background: 'rgba(255,255,255,.1)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{
                            width: `${Math.min(100, (st[idx] / 200) * 100)}%`,
                            height: '100%',
                            background: theme.accent,
                            borderRadius: 3
                          }} />
                        </div>
                        <span style={{
                          fontSize: 10,
                          color: '#fff',
                          width: 24,
                          textAlign: 'right',
                          flexShrink: 0,
                          fontVariantNumeric: 'tabular-nums',
                          fontWeight: 600
                        }}>
                          {st[idx]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Attaques */}
                {member.moves && member.moves.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center' }}>
                    {member.moves.map((mv, mi) => (
                      <span key={mi} style={{
                        fontSize: 10,
                        padding: '3px 6px',
                        borderRadius: 5,
                        background: hexToRgba(tc, 0.20),
                        border: `1px solid ${hexToRgba(tc, 0.35)}`,
                        color: '#fff',
                        fontWeight: 600
                      }}>
                        {mv}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </>
  );
}

function BadgeGridCard({ badge, col, onClick }) {
  const isComplete = isBadgeUnlocked(badge, col);
  // Display best encounter progress
  const bestEnc = useMemo(() => {
    let best = encUnlock(badge.encounters[0], col);
    for (let i = 1; i < badge.encounters.length; i++) {
      const cur = encUnlock(badge.encounters[i], col);
      if (cur.isComplete || (cur.ids.length && cur.owned / cur.ids.length > (best.ids.length ? best.owned / best.ids.length : 0))) {
        best = cur;
      }
    }
    return best;
  }, [badge.encounters, col]);

  const { ids, owned } = bestEnc;
  const bc = badge.bc;
  const hasGymBadge = !!badge.badgeName;
  const trainerImgUrl = getTrainerAvatarUrl(badge.name, badge.id);
  const badgeImgUrl = badge.badgeName ? getBadgeImageUrl(badge.badgeName) : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="trainer-card interactive-card"
      style={{
        width: '100%',
        textAlign: 'left',
        fontFamily: 'inherit',
        background: 'var(--surface-1, rgba(255,255,255,.05))',
        borderRadius: 14,
        overflow: 'hidden',
        cursor: 'pointer',
        border: `1px solid ${isComplete ? hexToRgba(bc, 0.45) : 'rgba(255,255,255,.10)'}`,
        padding: 0
      }}
    >
      {/* Barre couleur */}
      <div style={{ height: 3, background: isComplete ? bc : 'rgba(255,255,255,.10)' }} />

      <div style={{ padding: '12px 12px 10px' }}>
        {/* Ligne haut : icône + compteur */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: isComplete
              ? `linear-gradient(135deg, ${hexToRgba(bc, 0.18)}, ${hexToRgba(bc, 0.06)})`
              : 'rgba(255,255,255,.06)',
            border: `2px solid ${isComplete ? hexToRgba(bc, 0.55) : 'rgba(255,255,255,.14)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            flexShrink: 0
          }}>
            <img
              src={trainerImgUrl}
              alt=""
              width={44}
              height={44}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = TRAINER_PLACEHOLDER;
              }}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: isComplete ? 'none' : 'grayscale(100%) opacity(.38)'
              }}
            />
          </div>

          <div style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
            <div style={{
              fontSize: 16,
              fontWeight: 700,
              color: isComplete ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.72))',
              lineHeight: 1.1
            }}>
              {owned}
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted, rgba(255,255,255,.58))' }}>
                /{ids.length}
              </span>
            </div>
          </div>
        </div>

        {/* Nom dresseur */}
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 2 }}>
          {badge.name}
        </div>

        {/* Rôle */}
        <div style={{ fontSize: 11, color: 'var(--text-secondary, rgba(255,255,255,.72))', marginBottom: 2 }}>
          {badge.role}
        </div>

        {/* Ville */}
        <div style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.58))', marginBottom: hasGymBadge ? 6 : 8 }}>
          📍 {badge.city}
        </div>

        {/* Nom du badge (si arène) */}
        {hasGymBadge && (
          <div style={{ marginBottom: 8 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
              background: isComplete ? hexToRgba(bc, 0.22) : 'rgba(255,255,255,.06)',
              border: `1px solid ${isComplete ? hexToRgba(bc, 0.45) : 'rgba(255,255,255,.12)'}`,
              color: isComplete ? '#fff' : 'var(--text-muted, rgba(255,255,255,.6))'
            }}>
              {badgeImgUrl ? (
                <img
                  src={badgeImgUrl}
                  alt=""
                  width={13}
                  height={13}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = BADGE_PLACEHOLDER;
                  }}
                  style={{
                    width: 13,
                    height: 13,
                    objectFit: 'contain',
                    filter: isComplete ? 'none' : 'grayscale(100%) opacity(.38)'
                  }}
                />
              ) : (
                <span>🏅</span>
              )}
              {badge.badgeName}
            </span>
          </div>
        )}

        {/* Barre de progression */}
        <div style={{ height: 4, background: 'rgba(255,255,255,.10)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: ids.length ? `${(owned / ids.length) * 100}%` : '0%',
            background: isComplete ? bc : 'rgba(255,255,255,.35)',
            borderRadius: 2,
            transition: 'width 0.3s'
          }} />
        </div>
      </div>
    </button>
  );
}

// ── Carte succès grille ────────────────────────────────────────────────────
function AchievementGridCard({ ach, col }) {
  const isOk = ach.check(col);
  const isSecret = ach.secret && !isOk;

  const cl = isSecret ? '#64748b' : ach.color;
  const label = isSecret ? 'Succès Mystère' : ach.label;
  const desc = isSecret ? 'Débloquez ce succès mystère pour découvrir son secret.' : ach.desc;
  const icon = isSecret ? '🔒' : ach.icon;

  const prg = (ach.progress && !isSecret) ? ach.progress(col) : null;
  const profKey = !isSecret ? PROFESSOR_MAP[ach.id] : null;
  const profUrl = profKey ? `https://play.pokemonshowdown.com/sprites/trainers/${profKey}.png` : null;

  return (
    <div style={{
      background: 'var(--surface-1, rgba(255,255,255,.05))',
      borderRadius: 14,
      overflow: 'hidden',
      border: `1px solid ${isOk ? hexToRgba(cl, 0.42) : 'rgba(255,255,255,.10)'}`,
      display: 'flex',
      flexDirection: 'column',
      minHeight: 134
    }}>
      <div style={{ height: 3, background: isOk ? cl : 'rgba(255,255,255,.10)' }} />
      <div style={{ padding: '12px 12px 10px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: isOk ? hexToRgba(cl, 0.18) : 'rgba(255,255,255,.07)',
            border: `2px solid ${isOk ? hexToRgba(cl, 0.5) : 'rgba(255,255,255,.14)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            fontSize: 20
          }}>
            {profUrl ? (
              <img
                src={profUrl}
                alt=""
                width={44}
                height={44}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = TRAINER_PLACEHOLDER;
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  filter: isOk ? 'none' : 'grayscale(100%) opacity(.38)'
                }}
              />
            ) : (
              isOk ? icon : (isSecret ? '🔒' : icon)
            )}
          </div>
          <div style={{
            fontSize: 10,
            fontWeight: 700,
            background: isOk ? hexToRgba(cl, 0.18) : 'rgba(255,255,255,.06)',
            color: isOk ? '#fff' : 'var(--text-muted, rgba(255,255,255,.6))',
            borderRadius: 6,
            padding: '3px 8px',
            border: `1px solid ${isOk ? hexToRgba(cl, 0.35) : 'rgba(255,255,255,.12)'}`
          }}>
            {isOk ? '✓ Obtenu' : 'Bloqué'}
          </div>
        </div>

        <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
          {label}
        </div>
        <div style={{
          fontSize: 11,
          color: 'var(--text-secondary, rgba(255,255,255,.7))',
          lineHeight: 1.45,
          flex: 1,
          marginBottom: prg && !isOk ? 10 : 0
        }}>
          {desc}
        </div>

        {/* Barre de progression pour succès */}
        {prg && !isOk && (
          <div style={{ marginTop: 'auto' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 10,
              color: 'var(--text-muted, rgba(255,255,255,.6))',
              marginBottom: 4,
              fontVariantNumeric: 'tabular-nums'
            }}>
              <span>Progression</span>
              <span>{prg.cur}/{prg.max}</span>
            </div>
            <div style={{ height: 4, background: 'rgba(255,255,255,.10)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${prg.max ? Math.min(100, (prg.cur / prg.max) * 100) : 0}%`,
                background: cl,
                borderRadius: 2
              }} />
            </div>
          </div>
        )}
      </div>

      {/* Badge Detail Overlay with iOS NavigationStack & edge-swipe back */}
      {badgePresence.mounted && sel && (
        <BadgeDetail
          key={sel.id}
          badge={sel}
          col={col}
          theme={theme}
          phase={badgePresence.phase}
          onBack={() => setBadgeOpen(false)}
        />
      )}
    </div>
  );
}

// ── Écran principal ────────────────────────────────────────────────────────
export default function SuccesScreen({
  col,
  theme,
  initialSelectedBadgeId,
  onClearInitialSelectedBadge,
  initialCatFilter,
  initialDexMode,
  initialRTab,
  onClearInitialFilter
}) {
  const [sel, setSel] = useState(() =>
    initialSelectedBadgeId ? (BADGES.find((b) => b.id === initialSelectedBadgeId) || null) : null
  );
  const [badgeOpen, setBadgeOpen] = useState(() => Boolean(initialSelectedBadgeId));
  const badgePresence = usePresence(badgeOpen, 210);
  const [isScrolled, setIsScrolled] = useState(false);
  const [dexMode, setDexMode] = useState(initialDexMode || 'regional');
  const [catFilter, setCatFilter] = useState(initialCatFilter || 'all');
  const [rTab, setRTab] = useState(initialRTab || 'kanto');

  useEffect(() => {
    if (initialSelectedBadgeId && onClearInitialSelectedBadge) {
      onClearInitialSelectedBadge();
    }
  }, [initialSelectedBadgeId, onClearInitialSelectedBadge]);

  useEffect(() => {
    if (onClearInitialFilter) {
      onClearInitialFilter();
    }
  }, [onClearInitialFilter]);

  const regions = useMemo(() => {
    const regionSet = new Set(BADGES.map(b => b.region));
    return [...regionSet]
      .filter(r => REGION_LABELS[r])
      .sort((a, b) => (REGION_LABELS[a]?.order || 99) - (REGION_LABELS[b]?.order || 99));
  }, []);

  const ALL_TABS = useMemo(() => [
    ...regions.map(r => ({ id: r, l: REGION_LABELS[r]?.l || r, type: 'region' })),
    { id: 'tout', l: '🌍 Tout', type: 'tout' },
    { id: 'global', l: '🏆 Global', type: 'global' },
  ], [regions]);

  // Base des badges et succès selon dexMode et rTab
  const { baseBadges, baseAchievements } = useMemo(() => {
    if (dexMode === 'national') {
      return {
        baseBadges: BADGES,
        baseAchievements: ACHIEVEMENTS,
      };
    }
    if (rTab === 'tout') {
      const regionalAchs = ACHIEVEMENTS.filter(ach => ach.region && ach.region !== 'global');
      return {
        baseBadges: BADGES,
        baseAchievements: regionalAchs,
      };
    }
    if (rTab === 'global') {
      const globalAchs = ACHIEVEMENTS.filter(ach => ach.region === 'global' || !ach.region);
      return {
        baseBadges: [],
        baseAchievements: globalAchs,
      };
    }
    const badgesOfRegion = BADGES.filter(b => b.region === rTab);
    const achsOfRegion = ACHIEVEMENTS.filter(ach => {
      if (!ach.region || ach.region === 'global') return false;
      return getBadgeRegionKeys(ach.region).includes(rTab);
    });
    return {
      baseBadges: badgesOfRegion,
      baseAchievements: achsOfRegion,
    };
  }, [dexMode, rTab]);

  // Filtrage selon la catégorie sélectionnée
  const { filteredBadges, filteredAchievements } = useMemo(() => {
    if (catFilter === 'all') {
      return { filteredBadges: baseBadges, filteredAchievements: baseAchievements };
    }
    return {
      filteredBadges: baseBadges.filter(b => getBadgeCategory(b) === catFilter),
      filteredAchievements: baseAchievements.filter(ach => getAchievementCategory(ach) === catFilter),
    };
  }, [baseBadges, baseAchievements, catFilter]);

  // KPIs calculés sur la sélection filtrée (cohérents avec le filtre catégorie actif)
  const totalBadges = filteredBadges.length;
  const unlockedBadges = useMemo(() => filteredBadges.filter(b => isBadgeUnlocked(b, col)).length, [filteredBadges, col]);

  const totalAchs = filteredAchievements.length;
  const unlockedAchs = useMemo(() => filteredAchievements.filter(a => a.check(col)).length, [filteredAchievements, col]);

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* En-tête */}
      <div className={`ios-header${isScrolled ? ' is-scrolled' : ''}`} style={{ flexShrink: 0, padding: '14px 16px 8px', zIndex: 2 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: -0.4, lineHeight: 1.15 }}>
          Succès &amp; Badges
        </h1>

        {/* iOS Sliding Segmented Control */}
        <div
          role="group"
          aria-label="Mode d'affichage des succès"
          style={{
            position: 'relative',
            display: 'flex',
            background: 'var(--surface-2, rgba(255,255,255,.07))',
            borderRadius: 10,
            padding: 3,
            marginTop: 10,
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
                  padding: '8px 0',
                  minHeight: 36,
                  borderRadius: 7,
                  border: 'none',
                  background: 'transparent',
                  color: active ? (theme.accentFg || '#0a0a0f') : 'var(--text-secondary, rgba(255,255,255,.72))',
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

        {/* Compteurs de progression */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'baseline', marginTop: 4, marginBottom: 4, fontVariantNumeric: 'tabular-nums' }}>
          {totalBadges > 0 && (
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
              Badges{' '}
              <span style={{ color: theme.accent }}>{unlockedBadges}</span>
              <span style={{ color: 'var(--text-muted, rgba(255,255,255,.58))', fontSize: 13, fontWeight: 500 }}>/{totalBadges}</span>
            </div>
          )}
          {totalAchs > 0 && (
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
              Succès{' '}
              <span style={{ color: theme.accent }}>{unlockedAchs}</span>
              <span style={{ color: 'var(--text-muted, rgba(255,255,255,.58))', fontSize: 13, fontWeight: 500 }}>/{totalAchs}</span>
            </div>
          )}
        </div>

        {/* Onglets région (Régional uniquement) */}
        {dexMode === 'regional' && (
          <div style={{ display: 'flex', gap: 6, marginTop: 8, overflowX: 'auto', paddingBottom: 2 }}>
            {ALL_TABS.map(t => {
              const active = rTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRTab(t.id)}
                  style={{
                    padding: '7px 14px',
                    minHeight: 34,
                    borderRadius: 20,
                    flexShrink: 0,
                    border: active ? `1px solid ${theme.accent}` : '1px solid rgba(255,255,255,.14)',
                    background: active ? hexToRgba(theme.accent, 0.16) : 'transparent',
                    color: active ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.72))',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: 'inherit'
                  }}
                >
                  {t.l}
                </button>
              );
            })}
          </div>
        )}

        {/* Filtres de catégorie */}
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4, marginTop: 8, marginBottom: 2 }}>
          {CATEGORY_FILTERS.map(f => {
            const active = catFilter === f.k;
            return (
              <button
                key={f.k}
                type="button"
                aria-pressed={active}
                onClick={() => setCatFilter(f.k)}
                style={{
                  padding: '7px 13px',
                  minHeight: 34,
                  borderRadius: 20,
                  flexShrink: 0,
                  border: active ? `1px solid ${f.c}` : '1px solid rgba(255,255,255,.14)',
                  background: active ? hexToRgba(f.c.startsWith('#') ? f.c : '#888888', 0.18) : 'transparent',
                  color: active ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.72))',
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
      </div>

      {/* Contenu */}
      <div
        className="scroll-region"
        onScroll={(e) => {
          const next = e.currentTarget.scrollTop > 4;
          if (next !== isScrolled) setIsScrolled(next);
        }}
        style={{
          flex: '1 1 0%',
          overflowY: 'auto',
          padding: '8px 14px 20px'
        }}
      >
        {filteredBadges.length > 0 && (
          <section style={{ marginBottom: 16 }}>
            <h2 style={{
              color: 'var(--text-muted, rgba(255,255,255,.6))',
              fontWeight: 700,
              letterSpacing: 0.8,
              textTransform: 'uppercase',
              marginBottom: 10,
              fontSize: 11
            }}>
              Badges ({unlockedBadges}/{totalBadges})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
              {filteredBadges.map(badge => (
                <BadgeGridCard
                  key={badge.id}
                  badge={badge}
                  col={col}
                  onClick={() => {
                    setSel(badge);
                    setBadgeOpen(true);
                  }}
                />
              ))}
            </div>
          </section>
        )}

        {filteredAchievements.length > 0 && (
          <section>
            <h2 style={{
              color: 'var(--text-muted, rgba(255,255,255,.6))',
              fontWeight: 700,
              letterSpacing: 0.8,
              textTransform: 'uppercase',
              marginBottom: 10,
              fontSize: 11,
              marginTop: filteredBadges.length > 0 ? 18 : 0
            }}>
              Succès ({unlockedAchs}/{totalAchs})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
              {filteredAchievements.map(ach => (
                <AchievementGridCard
                  key={ach.id}
                  ach={ach}
                  col={col}
                />
              ))}
            </div>
          </section>
        )}

        {filteredBadges.length === 0 && filteredAchievements.length === 0 && (
          <div style={{
            textAlign: 'center',
            color: 'var(--text-muted, rgba(255,255,255,.6))',
            padding: '44px 16px',
            fontSize: 14
          }}>
            <div style={{ marginBottom: 12 }}>Aucun badge ou succès dans cette catégorie.</div>
            {catFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setCatFilter('all')}
                style={{
                  padding: '8px 16px',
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
                Afficher toutes les catégories
              </button>
            )}
          </div>
        )}
      </div>

      {/* Badge Detail Overlay with iOS NavigationStack & edge-swipe back */}
      {badgePresence.mounted && sel && (
        <BadgeDetail
          key={sel.id}
          badge={sel}
          col={col}
          theme={theme}
          phase={badgePresence.phase}
          onBack={() => setBadgeOpen(false)}
        />
      )}
    </div>
  );
}
