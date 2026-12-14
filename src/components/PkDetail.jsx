import React, { useState, useEffect, useMemo, useRef } from 'react';
import PkImg from './PkImg.jsx';
import TBadge from './TBadge.jsx';
import Card from './Card.jsx';
import Lbl from './Lbl.jsx';
import {
  STATUS_CONFIG,
  TYPE_COLORS,
  TYPE_TEXT_COLORS,
  TYPE_LABELS,
  STATS,
  TRAINERS,
  PKM,
  getTypeEffectiveness
} from '../data/index.js';
import { hexToRgba } from '../utils/color.js';
import { useSwipeDismiss } from '../hooks/useSwipeDismiss.js';

// Cache module-level pour ne charger les gros datasets (PDEX 816 Ko, FORMS 49 Ko, DETAILS 26 Ko) qu'une seule fois à la demande
let heavyDataPromise = null;
let heavyDataCache = null;

function loadHeavyData() {
  if (heavyDataCache) return Promise.resolve(heavyDataCache);
  if (!heavyDataPromise) {
    heavyDataPromise = Promise.all([
      import('../data/pokedexEntries.js'),
      import('../data/pokemonForms.js'),
      import('../data/pokemonDetails.js')
    ]).then(([pdexMod, formsMod, detailsMod]) => {
      heavyDataCache = {
        PDEX: pdexMod.PDEX,
        POKEMON_FORMS: formsMod.POKEMON_FORMS,
        PKM_DETAILS: detailsMod.PKM_DETAILS
      };
      return heavyDataCache;
    });
  }
  return heavyDataPromise;
}

function getFormDescription(p, form) {
  const name = form.name;
  const typesStr = form.types.map(t => TYPE_LABELS[t] || t).join('/');

  if (name.includes('Méga-') || name.includes(' Mega')) {
    return `Sous l'effet de la Méga-Évolution, ${name} voit sa puissance décuplée. Son type devient ${typesStr} et ses statistiques de combat sont considérablement améliorées.`;
  }
  if (name.includes('Gigamax')) {
    return `Sous sa forme Gigamax, ${name} atteint une taille gigantesque sous l'influence de l'énergie Dynamax. Ses capacités de type principal se transforment en redoutables attaques G-Max.`;
  }
  if (name.includes("Forme d'Alola")) {
    return `Variété de ${p.name} adaptée à l'archipel d'Alola. Pour survivre dans ce nouvel environnement, ce Pokémon a évolué pour devenir de type ${typesStr}.`;
  }
  if (name.includes('Forme de Galar')) {
    return `Variété de ${p.name} propre à la région de Galar. Son apparence et son comportement ont changé, et son type est désormais ${typesStr}.`;
  }
  if (name.includes('Forme de Hisui')) {
    return `Forme ancienne de ${p.name} que l'on trouvait jadis dans la région de Hisui. Adapté aux rudes conditions de cette époque, son type est ${typesStr}.`;
  }
  if (name.includes('Forme de Paldea')) {
    return `Variété de ${p.name} que l'on trouve dans la région de Paldea. Son mode de vie unique dans cette région lui confère le type ${typesStr}.`;
  }
  if (name.includes('Forme Originelle')) {
    return `Forme originelle et véritable de ${p.name}, révélant sa puissance divine dans sa dimension natale. Son type est ${typesStr}.`;
  }

  return `Forme alternative de ${p.name} de type ${typesStr}.`;
}

const STAT_LABELS = ['PV', 'Attaque', 'Défense', 'Atk. Sp.', 'Déf. Sp.', 'Vitesse'];

export default function PkDetail({ p, status, col = {}, onBack, onSet, onNavigate, theme, getLoc, phase = 'entered' }) {
  const [selectedForm, setSelectedForm] = useState(null);
  const [extraData, setExtraData] = useState(heavyDataCache);
  const backBtnRef = useRef(null);
  const { targetRef, backdropRef, handlers } = useSwipeDismiss({
    direction: 'right',
    edgeZone: 36,
    onDismiss: onBack
  });

  useEffect(() => {
    if (heavyDataCache) return undefined;
    let active = true;
    // Defer the ~890 KB chunk load until the 320ms slide-in transition finishes
    // so main-thread JS parsing never stutters the opening animation on mobile.
    const timer = setTimeout(() => {
      loadHeavyData().then(data => {
        if (active) setExtraData(data);
      });
    }, 340);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    // Wait until push transition settles & use preventScroll so WebKit never
    // force-scrolls the viewport toward an off-screen translated button.
    const timer = setTimeout(() => {
      backBtnRef.current?.focus({ preventScroll: true });
    }, 330);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  const loc = getLoc(p.id);
  const chain = p.evoChain || [p.id];
  const rel = useMemo(() => TRAINERS.filter(t => t.team.includes(p.id)), [p.id]);
  const st = selectedForm && selectedForm.stats ? selectedForm.stats : STATS[p.id];
  const bst = st ? st.reduce((sum, v) => sum + v, 0) : 0;
  const sc = STATUS_CONFIG[status] || STATUS_CONFIG[null];

  const currentName = selectedForm ? selectedForm.name : p.name;
  const currentTypes = selectedForm ? selectedForm.types : p.types;

  const { currentWeak, currentResist } = useMemo(() => {
    const eff = getTypeEffectiveness(currentTypes);
    return {
      currentWeak: [...eff.weaknesses].sort((a, b) => b.mult - a.mult),
      currentResist: [...eff.resistances].sort((a, b) => a.mult - b.mult)
    };
  }, [currentTypes]);

  const currentImage = selectedForm
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${selectedForm.poke_id}.png`
    : null;
  const currentTc = TYPE_COLORS[currentTypes[0]] || '#888888';
  const currentTcText = TYPE_TEXT_COLORS[currentTypes[0]] || '#e2e8f0';

  const detailsMap = extraData?.PKM_DETAILS;
  const formsMap = extraData?.POKEMON_FORMS;
  const pdexMap = extraData?.PDEX;

  const currentHeight = selectedForm && selectedForm.height !== undefined ? selectedForm.height : detailsMap?.[p.id]?.h;
  const currentWeight = selectedForm && selectedForm.weight !== undefined ? selectedForm.weight : detailsMap?.[p.id]?.w;
  const altForms = formsMap?.[p.id] || [];

  const formEntries = useMemo(() => {
    const baseEntries = pdexMap?.[p.id] || [];
    if (selectedForm) {
      const descText = getFormDescription(p, selectedForm);
      return [{ g: 'Forme', t: descText }, ...baseEntries];
    }
    if (!pdexMap) return null;
    return baseEntries.length ? baseEntries : [{ g: 'Pokédex', t: 'Aucune donnée.' }];
  }, [p, selectedForm, pdexMap]);

  const cycleStatus = () => {
    const next = !status ? 'en main' : status === 'en main' ? 'rangé' : null;
    onSet(next);
  };

  const handleEvoClick = (eid) => {
    if (eid !== p.id && onNavigate && PKM[eid]) {
      onNavigate(PKM[eid]);
    }
  };

  const unlockedTrainers = useMemo(
    () => rel.filter(tr => tr.team.every(id => col[id] === 'rangé' || col[id] === 'en main')),
    [rel, col]
  );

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
        aria-label={`Fiche de ${currentName}`}
        className="ios-push-screen"
        data-phase={phase}
        style={{
          overflow: 'hidden',
          background: theme.bg,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
      {/* Top action bar (seamless with status bar, no inverted gradient seam) */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 14px',
        background: theme.bg,
        borderBottom: '1px solid var(--border-subtle, rgba(255,255,255,.08))',
        flexShrink: 0,
        zIndex: 2
      }}>
        <button
          ref={backBtnRef}
          type="button"
          onClick={onBack}
          className="interactive-card"
          style={{
            background: 'var(--surface-2, rgba(255,255,255,.1))',
            border: '1px solid var(--border-subtle, rgba(255,255,255,.16))',
            color: '#fff',
            borderRadius: 20,
            padding: '8px 14px',
            minHeight: 40,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            fontFamily: 'inherit'
          }}
        >
          ← Pokédex
        </button>

        <button
          type="button"
          onClick={cycleStatus}
          className="interactive-card"
          style={{
            background: status ? hexToRgba(sc.color, 0.16) : 'var(--surface-2, rgba(255,255,255,.1))',
            border: `1px solid ${status ? hexToRgba(sc.color, 0.45) : 'var(--border-subtle, rgba(255,255,255,.16))'}`,
            color: status ? sc.color : '#fff',
            borderRadius: 20,
            padding: '8px 14px',
            minHeight: 40,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 700,
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <span key={status || 'none'} aria-hidden="true" className="status-pop">{sc.icon}</span>
          <span>{sc.label}</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div
        className="scroll-region"
        style={{
          flex: '1 1 0%',
          overflowY: 'auto',
          overflowX: 'hidden',
          paddingBottom: 'calc(24px + env(safe-area-inset-bottom))'
        }}
      >
        <div style={{
          background: `radial-gradient(ellipse 75% 60% at 50% 36%, ${hexToRgba(currentTc, 0.2)}, transparent 75%)`,
          paddingTop: 8,
          paddingBottom: 14
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
            <PkImg p={p} sz={164} imgUrl={currentImage} eager />
          </div>
          <div style={{ textAlign: 'center', padding: '0 16px' }}>
            <div style={{
              fontSize: 12,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              color: currentTcText,
              marginBottom: 4
            }}>
              #{String(p.id).padStart(3, '0')}
            </div>
            <h2 style={{
              fontSize: 26,
              fontWeight: 700,
              color: '#fff',
              letterSpacing: -0.4
            }}>
              {currentName}
            </h2>
            {currentHeight != null && (
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 5, fontVariantNumeric: 'tabular-nums' }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary, rgba(255,255,255,.76))', fontWeight: 600 }}>
                  {(currentHeight / 10).toFixed(1)} m
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-muted, rgba(255,255,255,.45))' }}>·</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary, rgba(255,255,255,.76))', fontWeight: 600 }}>
                  {(currentWeight / 10).toFixed(1)} kg
                </span>
              </div>
            )}
            <div style={{ display: 'flex', gap: 7, justifyContent: 'center', marginTop: 10 }}>
              {currentTypes.map(t => (
                <TBadge key={t} type={t} />
              ))}
            </div>
          </div>
        </div>

        <div style={{
          padding: '6px 14px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }}>
          {/* Status Selection */}
          <Card>
            <Lbl>Statut dans la collection</Lbl>
            <div role="group" aria-label="Choisir le statut" style={{ display: 'flex', gap: 8 }}>
              {['rangé', 'en main', null].map(s => {
                const cfg = STATUS_CONFIG[s];
                const on = status === s;
                return (
                  <button
                    key={String(s)}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onSet(s)}
                    style={{
                      flex: 1,
                      padding: '10px 6px',
                      minHeight: 58,
                      borderRadius: 10,
                      border: on ? `2px solid ${cfg.color}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                      background: on ? hexToRgba(cfg.color, 0.16) : 'rgba(255,255,255,.04)',
                      color: on ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.72))',
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      fontFamily: 'inherit'
                    }}
                  >
                    <span aria-hidden="true" style={{ fontSize: 18, color: on ? cfg.color : 'inherit' }}>{cfg.icon}</span>
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Placement in binder */}
          {status === 'rangé' && (
            <Card>
              <Lbl>Classeur {loc.classeur} — {loc.regionName || '?'}</Lbl>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {[
                  ['Page', loc.page],
                  ['Côté', loc.side],
                  ['Ligne', loc.row],
                  ['Col.', loc.col]
                ].map(([label, val]) => (
                  <div
                    key={label}
                    style={{
                      background: 'var(--surface-2, rgba(255,255,255,.08))',
                      borderRadius: 8,
                      padding: '8px 6px',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{
                      fontSize: 10,
                      color: 'var(--text-muted, rgba(255,255,255,.62))',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      marginBottom: 3
                    }}>
                      {label}
                    </div>
                    <div style={{
                      fontSize: 14,
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                      color: theme.accent
                    }}>
                      {val}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Weaknesses & Resistances */}
          <Card>
            <Lbl>Faiblesses</Lbl>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {currentWeak.length ? (
                currentWeak.map(w => <TBadge key={w.type} type={w.type} mult={w.mult} />)
              ) : (
                <span style={{ color: 'var(--text-muted, rgba(255,255,255,.62))', fontSize: 12 }}>Aucune</span>
              )}
            </div>
            <Lbl>Résistances &amp; Immunités</Lbl>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {currentResist.length ? (
                currentResist.map(r => <TBadge key={r.type} type={r.type} mult={r.mult} />)
              ) : (
                <span style={{ color: 'var(--text-muted, rgba(255,255,255,.62))', fontSize: 12 }}>Aucune</span>
              )}
            </div>
          </Card>

          {/* Formes Spéciales */}
          {altForms.length > 0 && (
            <Card>
              <Lbl>Formes alternatives</Lbl>
              <div style={{
                display: 'flex',
                gap: 8,
                overflowX: 'auto',
                paddingBottom: 4,
                WebkitOverflowScrolling: 'touch'
              }}>
                <button
                  type="button"
                  aria-pressed={selectedForm === null}
                  onClick={() => setSelectedForm(null)}
                  style={{
                    flexShrink: 0,
                    width: 92,
                    padding: '8px',
                    borderRadius: 10,
                    border: selectedForm === null ? `2px solid ${TYPE_COLORS[p.types[0]] || '#888888'}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                    background: selectedForm === null ? 'var(--surface-2, rgba(255,255,255,.09))' : 'rgba(0,0,0,.18)',
                    color: selectedForm === null ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.72))',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    fontFamily: 'inherit'
                  }}
                >
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`}
                    alt="Normal"
                    width={42}
                    height={42}
                    onError={(e) => { e.currentTarget.onerror = null; }}
                    style={{ width: 42, height: 42, objectFit: 'contain' }}
                  />
                  <span style={{ fontSize: 11, fontWeight: 600, textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                    Normal
                  </span>
                </button>

                {altForms.map(form => {
                  const isActive = selectedForm?.poke_id === form.poke_id;
                  const formTc = TYPE_COLORS[form.types[0]] || '#888888';
                  return (
                    <button
                      key={form.poke_id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedForm(form)}
                      style={{
                        flexShrink: 0,
                        width: 92,
                        padding: '8px',
                        borderRadius: 10,
                        border: isActive ? `2px solid ${formTc}` : '1px solid var(--border-subtle, rgba(255,255,255,.12))',
                        background: isActive ? 'var(--surface-2, rgba(255,255,255,.09))' : 'rgba(0,0,0,.18)',
                        color: isActive ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.72))',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                        fontFamily: 'inherit'
                      }}
                    >
                      <img
                        src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${form.poke_id}.png`}
                        alt={form.name}
                        width={42}
                        height={42}
                        style={{ width: 42, height: 42, objectFit: 'contain' }}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`;
                        }}
                      />
                      <span style={{ fontSize: 11, fontWeight: 600, textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                        {form.name.replace(p.name, '').trim() || 'Alternative'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Base Stats with BST and cohesive color scale */}
          {st && (
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                <Lbl style={{ marginBottom: 0 }}>Stats de base</Lbl>
                <span style={{ fontSize: 12, fontWeight: 700, color: theme.accent, fontVariantNumeric: 'tabular-nums' }}>
                  Total {bst}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {STAT_LABELS.map((lbl, idx) => {
                  const v = st[idx];
                  const pct = Math.min(100, (v / 200) * 100);
                  const barColor = v >= 110 ? '#22c55e' : v >= 75 ? theme.accent : 'rgba(255,255,255,0.42)';
                  return (
                    <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 58,
                        fontSize: 11,
                        color: 'var(--text-secondary, rgba(255,255,255,.76))',
                        fontWeight: 600,
                        textAlign: 'right',
                        flexShrink: 0
                      }}>
                        {lbl}
                      </div>
                      <div style={{
                        fontSize: 12,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                        color: '#fff',
                        width: 30,
                        textAlign: 'right',
                        flexShrink: 0
                      }}>
                        {v}
                      </div>
                      <div style={{
                        flex: 1,
                        height: 6,
                        background: 'rgba(255,255,255,.1)',
                        borderRadius: 3,
                        overflow: 'hidden'
                      }}>
                        <div
                          className="gpu-bar"
                          style={{
                            background: barColor,
                            borderRadius: 3,
                            transform: `scaleX(${pct / 100})`
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Evolutions */}
          {chain.length > 1 && (
            <Card>
              <Lbl>Évolutions</Lbl>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
                {chain.flatMap((eid, idx) => {
                  const ep = PKM[eid];
                  if (!ep) return [];
                  const isc = eid === p.id;
                  return [
                    idx > 0 && (
                      <span
                        key={`arr${idx}`}
                        aria-hidden="true"
                        style={{ color: 'var(--text-muted, rgba(255,255,255,.62))', fontSize: 14, flexShrink: 0 }}
                      >
                        →
                      </span>
                    ),
                    <button
                      key={eid}
                      type="button"
                      disabled={isc}
                      aria-current={isc ? 'step' : undefined}
                      onClick={() => handleEvoClick(eid)}
                      style={{
                        textAlign: 'center',
                        flexShrink: 0,
                        background: isc ? hexToRgba(currentTc, 0.18) : 'rgba(255,255,255,.04)',
                        borderRadius: 10,
                        padding: '6px 10px',
                        border: isc ? `1px solid ${hexToRgba(currentTc, 0.45)}` : '1px solid transparent',
                        minWidth: 68,
                        cursor: isc ? 'default' : 'pointer',
                        fontFamily: 'inherit',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 3
                      }}
                    >
                      <PkImg p={ep} sz={46} />
                      <div style={{
                        fontSize: 11,
                        color: isc ? '#fff' : 'var(--text-secondary, rgba(255,255,255,.76))',
                        fontWeight: isc ? 700 : 500,
                        lineHeight: 1.25
                      }}>
                        {ep.name}
                      </div>
                    </button>
                  ];
                }).filter(Boolean)}
              </div>
            </Card>
          )}

          {/* Pokédex Entries */}
          <Card>
            <Lbl>Entrées Pokédex</Lbl>
            {!formEntries ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted, rgba(255,255,255,.62))', padding: '8px 0' }}>
                Chargement des entrées Pokédex...
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {formEntries.map((en, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      paddingTop: idx > 0 ? 8 : 0,
                      borderTop: idx > 0 ? '1px solid var(--border-subtle, rgba(255,255,255,.09))' : 'none'
                    }}
                  >
                    <span style={{
                      minWidth: 78,
                      fontSize: 11,
                      fontWeight: 700,
                      color: theme.accent,
                      lineHeight: 1.45,
                      flexShrink: 0
                    }}>
                      {en.g}
                    </span>
                    <p style={{
                      flex: 1,
                      fontSize: 13,
                      lineHeight: 1.5,
                      color: 'var(--text-secondary, rgba(255,255,255,.82))'
                    }}>
                      {en.t}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Related Trainers – only shown when fully unlocked */}
          {unlockedTrainers.length > 0 && (
            <Card>
              <Lbl>Dresseurs associés</Lbl>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {unlockedTrainers.map(tr => (
                  <div
                    key={tr.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      background: 'var(--surface-2, rgba(255,255,255,.07))',
                      borderRadius: 10
                    }}
                  >
                    <div style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: hexToRgba(tr.bc, 0.22),
                      border: `2px solid ${hexToRgba(tr.bc, 0.45)}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 15,
                      flexShrink: 0
                    }}>
                      {tr.role === 'Rival' ? '⚔️' : tr.role === 'Élite 4' ? '👑' : '🏆'}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
                        {tr.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                        {tr.role} · {tr.city}
                      </div>
                    </div>
                    {tr.badge && (
                      <div style={{
                        marginLeft: 'auto',
                        fontSize: 11,
                        color: '#fff',
                        fontWeight: 700,
                        background: hexToRgba(tr.bc, 0.25),
                        borderRadius: 6,
                        padding: '3px 8px'
                      }}>
                        {tr.badge}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
      </div>
    </>
  );
}
