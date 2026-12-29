import React, { useState, useMemo, useRef, useEffect } from 'react';
import { REGIONS, PLIST, BADGES, ACHIEVEMENTS } from '../data/index.js';
import { hexToRgba } from '../utils/color.js';
import { validateCollectionImport } from '../utils/storage.js';
import { isBadgeUnlocked, getBadgeRegionKeys, formatCompletionPct } from '../utils/progression.js';

const RTABS = [
  { id: 'global', l: '🌍 Tout' },
  { id: 'kanto', l: '🔴 Kanto' },
  { id: 'johto', l: '⭐ Johto' },
  { id: 'hoenn', l: '💚 Hoenn' },
  { id: 'sinnoh', l: '❄️ Sinnoh' },
  { id: 'unys', l: '⛰️ Unys' },
  { id: 'kalos', l: '⚜️ Kalos' },
  { id: 'alola', l: '☀️ Alola' },
  { id: 'meltan', l: '🔩 Meltan' },
  { id: 'galar', l: '🛡️ Galar' },
  { id: 'hisui', l: '🗻 Hisui' },
  { id: 'paldea', l: '🍊 Paldea' }
];

function getFirstBadgeRegion(dashRegion) {
  const keys = getBadgeRegionKeys(dashRegion);
  return keys[0] || 'global';
}

function isAchInDashboardRegion(ach, dashRegion) {
  if (dashRegion === 'global') return true;
  if (!ach.region || ach.region === 'global') return false;
  if (ach.region === dashRegion) return true;
  if (dashRegion === 'unys' && ach.region === 'b2w2') return true;
  return false;
}

export default function DashboardScreen({ col, setCol, theme, onNavigateToSucces, onOpenWants }) {
  const [rTab, setRTab] = useState('global');
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showFeedback = (text, kind = 'success') => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setFeedback({ text, kind });
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 4000);
  };

  // Breakdown par région pour la vue "Tout"
  const regionBreakdown = useMemo(() => {
    return REGIONS.map(reg => {
      let r = 0;
      let m = 0;
      const total = reg.range[1] - reg.range[0] + 1;
      for (let id = reg.range[0]; id <= reg.range[1]; id++) {
        const st = col[id];
        if (st === 'rangé') r++;
        else if (st === 'en main') m++;
      }
      const owned = r + m;
      return {
        id: reg.id,
        name: reg.name,
        r,
        m,
        owned,
        total,
        pct: formatCompletionPct(owned, total)
      };
    });
  }, [col]);

  const s = useMemo(() => {
    const reg = REGIONS.find(r => r.id === rTab);
    const base = reg ? PLIST.filter(p => p.id >= reg.range[0] && p.id <= reg.range[1]) : PLIST;
    let r = 0;
    let m = 0;
    for (let i = 0; i < base.length; i++) {
      const st = col[base[i].id];
      if (st === 'rangé') r++;
      else if (st === 'en main') m++;
    }
    const t = base.length;

    const badgeRegions = rTab === 'global' ? null : getBadgeRegionKeys(rTab);
    const regionBadges = badgeRegions
      ? BADGES.filter(b => badgeRegions.includes(b.region))
      : BADGES;
    const ub = regionBadges.filter(b => isBadgeUnlocked(b, col)).length;
    const tb = regionBadges.length;

    const regionAchs = rTab === 'global'
      ? ACHIEVEMENTS
      : ACHIEVEMENTS.filter(ach => isAchInDashboardRegion(ach, rTab));

    const achStats = {
      starters: { cur: 0, total: 0, label: 'Starters complets', icon: '🌱' },
      prof:     { cur: 0, total: 0, label: 'Félicitations Profs', icon: '🎓' },
      gyms:     { cur: 0, total: 0, label: 'Succès Arènes', icon: '🏅' },
      maitrise: { cur: 0, total: 0, label: 'Maîtrises de Type', icon: '🥋' },
      pokedex:  { cur: 0, total: 0, label: 'Paliers Pokédex', icon: '📖' },
      special:  { cur: 0, total: 0, label: 'Succès Spéciaux', icon: '🌟' },
    };

    regionAchs.forEach(ach => {
      const key = ach.type === 'special' && ach.id === 'dresseur-ultime' ? 'pokedex' : ach.type;
      if (achStats[key]) {
        achStats[key].total += 1;
        if (ach.check(col)) achStats[key].cur += 1;
      }
    });

    const sortedGoals = Object.entries(achStats)
      .map(([key, data]) => ({
        key,
        ...data,
        pct: formatCompletionPct(data.cur, data.total)
      }))
      .filter(cat => cat.total > 0)
      .sort((a, b) => b.pct - a.pct || b.cur - a.cur);

    return {
      r,
      m,
      t,
      pct: formatCompletionPct(r + m, t),
      ub,
      tb,
      badgesPct: formatCompletionPct(ub, tb),
      achStats: sortedGoals
    };
  }, [col, rTab]);

  // Anneau segmenté compact (116x116) : vert = Rangé, ambre = En main
  const R = 46;
  const ST = 10;
  const circ = 2 * Math.PI * R;
  const rLen = s.t ? (s.r / s.t) * circ : 0;
  const mLen = s.t ? (s.m / s.t) * circ : 0;

  const handleExport = () => {
    const d = JSON.stringify({ collection: col, version: '3.0' }, null, 2);
    const bl = new Blob([d], { type: 'application/json' });
    const u = URL.createObjectURL(bl);
    const link = document.createElement('a');
    link.href = u;
    link.download = 'pokeclasseur.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(u), 1000);
    showFeedback('Collection exportée (pokeclasseur.json).', 'success');
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        const rawCollection = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.collection !== undefined
          ? parsed.collection
          : parsed;
        const validation = validateCollectionImport(rawCollection);
        if (!validation.ok) {
          showFeedback(validation.error, 'error');
          return;
        }
        setCol(validation.data);
        const note = validation.ignoredCount > 0 ? ` (${validation.ignoredCount} entrées ignorées)` : '';
        showFeedback(`Collection importée avec succès${note}.`, 'success');
      } catch {
        showFeedback('Erreur lors de la lecture du fichier JSON.', 'error');
      }
    };
    reader.onloadend = () => {
      event.target.value = '';
    };
    reader.readAsText(file);
  };

  const catFilterMap = {
    starters: 'starter',
    gyms: 'arene',
    prof: 'prof',
    maitrise: 'maitrise',
    pokedex: 'pokedex',
    special: 'special',
  };

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflow: 'auto', padding: '14px 16px 24px' }}>
        {/* Title */}
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: -0.4, lineHeight: 1.15, marginBottom: 10 }}>
          Ma Progression
        </h1>

        {/* Region tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 14, overflowX: 'auto', paddingBottom: 2 }}>
          {RTABS.map(rt => {
            const active = rTab === rt.id;
            return (
              <button
                key={rt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setRTab(rt.id)}
                style={{
                  padding: '7px 14px',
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
                {rt.l}
              </button>
            );
          })}
        </div>

        {/* Compact Segmented Gauge + KPI summary */}
        <div style={{
          background: 'var(--surface-1, rgba(255,255,255,.05))',
          borderRadius: 16,
          padding: '16px',
          marginBottom: 12,
          border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
          display: 'flex',
          alignItems: 'center',
          gap: 18
        }}>
          <svg
            width={116}
            height={116}
            viewBox="0 0 116 116"
            role="img"
            aria-label={`Progression : ${s.pct}% complet (${s.r} rangés, ${s.m} en main sur ${s.t})`}
            style={{ flexShrink: 0 }}
          >
            <circle cx={58} cy={58} r={R} fill="none" stroke="rgba(255,255,255,.10)" strokeWidth={ST} />
            {/* Segment En main (ambre, commence après Rangé) */}
            {mLen > 0 && (
              <circle
                cx={58}
                cy={58}
                r={R}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={ST}
                strokeDasharray={`${mLen} ${circ}`}
                strokeDashoffset={-rLen}
                transform="rotate(-90 58 58)"
                style={{ transition: 'stroke-dasharray 0.35s ease, stroke-dashoffset 0.35s ease' }}
              />
            )}
            {/* Segment Rangé (vert) */}
            {rLen > 0 && (
              <circle
                cx={58}
                cy={58}
                r={R}
                fill="none"
                stroke="#22c55e"
                strokeWidth={ST}
                strokeDasharray={`${rLen} ${circ}`}
                strokeDashoffset={0}
                transform="rotate(-90 58 58)"
                style={{ transition: 'stroke-dasharray 0.35s ease' }}
              />
            )}
            <text
              x={58}
              y={55}
              textAnchor="middle"
              fill="#fff"
              style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
            >
              {s.pct}%
            </text>
            <text
              x={58}
              y={72}
              textAnchor="middle"
              fill="rgba(255,255,255,.65)"
              style={{ fontSize: 11, fontWeight: 500 }}
            >
              complet
            </text>
          </svg>

          <div style={{ flex: 1, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#fff', marginBottom: 10 }}>
              {s.r + s.m}
              <span style={{ color: 'var(--text-muted, rgba(255,255,255,.62))', fontSize: 15, fontWeight: 500 }}> / {s.t}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                { l: 'Rangé', v: s.r, c: '#22c55e', i: '✓' },
                { l: 'En main', v: s.m, c: '#f59e0b', i: '✋' },
                { l: 'Manquant', v: s.t - s.r - s.m, c: 'var(--text-muted, rgba(255,255,255,.62))', i: '○' }
              ].map(x => (
                <div key={x.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary, rgba(255,255,255,.78))' }}>
                    <span aria-hidden="true" style={{ color: x.c, width: 14, textAlign: 'center', fontWeight: 700 }}>{x.i}</span>
                    {x.l}
                  </span>
                  <span style={{ fontWeight: 700, color: '#fff' }}>{x.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Regional Horizontal Bar Chart (visible in "Tout" view) */}
        {rTab === 'global' && (
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 14,
            padding: '14px 16px',
            marginBottom: 12,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))'
          }}>
            <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12 }}>
              Complétion par région
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {regionBreakdown.map(reg => {
                const rPct = reg.total ? (reg.r / reg.total) * 100 : 0;
                const mPct = reg.total ? (reg.m / reg.total) * 100 : 0;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setRTab(reg.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      background: 'transparent',
                      border: 'none',
                      padding: '3px 0',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontFamily: 'inherit',
                      width: '100%'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
                      <span style={{ fontWeight: 600, color: '#fff' }}>{reg.name}</span>
                      <span style={{ color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                        <strong style={{ color: '#fff' }}>{reg.owned}</strong>/{reg.total} · {reg.pct}%
                      </span>
                    </div>
                    <div style={{ height: 6, background: 'rgba(255,255,255,.09)', borderRadius: 3, overflow: 'hidden', display: 'flex' }}>
                      {rPct > 0 && <div style={{ width: `${rPct}%`, height: '100%', background: '#22c55e' }} />}
                      {mPct > 0 && <div style={{ width: `${mPct}%`, height: '100%', background: '#f59e0b' }} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Objectifs & Succès progression */}
        {(s.tb > 0 || s.achStats.length > 0) && (
          <section style={{
            background: 'var(--surface-1, rgba(255,255,255,.05))',
            borderRadius: 14,
            padding: '14px 16px',
            marginBottom: 14,
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))'
          }}>
            <h2 style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))', fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12 }}>
              Objectifs &amp; Succès
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Badges row */}
              {s.tb > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateToSucces && onNavigateToSucces({
                    catFilter: 'all',
                    dexMode: 'regional',
                    rTab: rTab === 'global' ? 'tout' : getFirstBadgeRegion(rTab)
                  })}
                  className="interactive-card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    width: '100%',
                    textAlign: 'left',
                    background: 'transparent',
                    border: 'none',
                    cursor: onNavigateToSucces ? 'pointer' : 'default',
                    borderRadius: 8,
                    padding: '6px 4px',
                    fontFamily: 'inherit'
                  }}
                >
                  <span aria-hidden="true" style={{ fontSize: 22, width: 28, textAlign: 'center' }}>🏅</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5, fontVariantNumeric: 'tabular-nums' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Badges Débloqués</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                        <strong style={{ color: s.badgesPct === 100 ? '#22c55e' : theme.accent }}>{s.ub}</strong>/{s.tb} · {s.badgesPct}%
                      </span>
                    </div>
                    <div style={{ height: 6, background: 'rgba(255,255,255,.10)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%',
                        width: `${s.tb ? (s.ub / s.tb) * 100 : 0}%`,
                        background: s.badgesPct === 100 ? '#22c55e' : theme.accent,
                        borderRadius: 3
                      }} />
                    </div>
                  </div>
                  {onNavigateToSucces && <span aria-hidden="true" style={{ fontSize: 16, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>›</span>}
                </button>
              )}

              {/* Achievements rows (cohesive palette + sorted by % + % label) */}
              {s.achStats.map(cat => {
                const barColor = cat.pct === 100 ? '#22c55e' : theme.accent;
                const targetCatFilter = catFilterMap[cat.key] || 'all';
                const isGlobalCat = cat.key === 'pokedex' || cat.key === 'special' || cat.key === 'maitrise';

                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => onNavigateToSucces && onNavigateToSucces({
                      catFilter: targetCatFilter,
                      dexMode: isGlobalCat && rTab === 'global' ? 'national' : 'regional',
                      rTab: rTab === 'global' ? (isGlobalCat ? 'global' : 'tout') : getFirstBadgeRegion(rTab)
                    })}
                    className="interactive-card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      width: '100%',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      cursor: onNavigateToSucces ? 'pointer' : 'default',
                      borderRadius: 8,
                      padding: '6px 4px',
                      fontFamily: 'inherit'
                    }}
                  >
                    <span aria-hidden="true" style={{ fontSize: 22, width: 28, textAlign: 'center' }}>{cat.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5, fontVariantNumeric: 'tabular-nums' }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{cat.label}</span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                          <strong style={{ color: barColor }}>{cat.cur}</strong>/{cat.total} · {cat.pct}%
                        </span>
                      </div>
                      <div style={{ height: 6, background: 'rgba(255,255,255,.10)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${cat.total ? (cat.cur / cat.total) * 100 : 0}%`,
                          background: barColor,
                          borderRadius: 3
                        }} />
                      </div>
                    </div>
                    {onNavigateToSucces && <span aria-hidden="true" style={{ fontSize: 16, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>›</span>}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Inline feedback banner (replaces native alert) */}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            style={{
              marginBottom: 10,
              padding: '10px 14px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 600,
              background: feedback.kind === 'error' ? 'var(--danger-bg, rgba(239,68,68,.14))' : 'rgba(34, 197, 94, 0.14)',
              border: `1px solid ${feedback.kind === 'error' ? 'var(--danger-border, rgba(239,68,68,.42))' : 'rgba(34, 197, 94, 0.42)'}`,
              color: '#fff'
            }}
          >
            {feedback.kind === 'error' ? '⚠️ ' : '✓ '}{feedback.text}
          </div>
        )}

        {/* Cardmarket Wants + Export / Import Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {onOpenWants && (
            <button
              type="button"
              onClick={onOpenWants}
              className="interactive-card"
              style={{
                width: '100%',
                padding: 15,
                minHeight: 48,
                borderRadius: 12,
                cursor: 'pointer',
                border: 'none',
                background: theme.accent,
                color: theme.accentFg || '#0a0a0f',
                fontSize: 14,
                fontWeight: 700,
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              📋 Liste de manquants (Cardmarket)
            </button>
          )}

          <button
            type="button"
            data-tour="export-btn"
            onClick={handleExport}
            className="interactive-card"
            style={{
              width: '100%',
              padding: 15,
              minHeight: 48,
              borderRadius: 12,
              cursor: 'pointer',
              border: `1px solid ${hexToRgba(theme.accent, 0.5)}`,
              background: hexToRgba(theme.accent, 0.16),
              color: '#fff',
              fontSize: 14,
              fontWeight: 700,
              fontFamily: 'inherit',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            📤 Exporter ma collection (JSON)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImport}
            className="sr-only"
            aria-label="Sélectionner un fichier JSON de collection à importer"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="interactive-card"
            style={{
              width: '100%',
              padding: 15,
              minHeight: 48,
              borderRadius: 12,
              cursor: 'pointer',
              border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.14))',
              background: 'var(--surface-1, rgba(255, 255, 255, 0.05))',
              color: 'var(--text-secondary, rgba(255, 255, 255, 0.85))',
              fontSize: 14,
              fontWeight: 700,
              fontFamily: 'inherit',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            📥 Importer une collection (JSON)
          </button>
        </div>
      </div>
    </div>
  );
}
