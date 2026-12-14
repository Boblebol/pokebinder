import React, { useState, useEffect, useRef } from 'react';
import { hexToRgba } from '../utils/color.js';

export const TOUR_STEPS = [
  {
    title: "Bienvenue sur PokéClasseur ! ✨",
    desc: "Cette application vous aide à organiser vos cartes Pokémon physiques dans vos vrais classeurs. Suivez ce guide pour découvrir toutes les fonctionnalités !",
    tab: "pokedex",
    target: null,
    position: "center"
  },
  {
    title: "Votre barre de navigation 🧭",
    desc: "5 onglets pour tout gérer : Pokédex, Succès, Classeurs, Stats et Configuration. Chaque onglet a un rôle unique !",
    tab: "pokedex",
    target: '[data-tour="tabbar"]',
    position: "above",
    padding: 6
  },
  {
    title: "Vos cartes Pokémon 🔴",
    desc: "Voici la grille de votre Pokédex. Tapez sur une carte pour voir ses détails complets : types, stats, évolutions, et sa position exacte dans le classeur.",
    tab: "pokedex",
    target: '[data-tour="first-card"]',
    position: "below",
    padding: 6
  },
  {
    title: "Le bouton statut 🔄",
    desc: "Ce bouton change l'état de la carte :\n○ Manquant → ✋ En main → ✓ Rangé → ○\nUtilisez-le pour suivre rapidement vos cartes !",
    tab: "pokedex",
    target: '[data-tour="status-btn"]',
    position: "below",
    padding: 8
  },
  {
    title: "Le Visuel des Classeurs 📖",
    desc: "Ce classeur interactif simule vos pages physiques. Chaque case montre la position exacte (page, côté, ligne, colonne). Tapez une case pour changer son statut !",
    tab: "binders",
    target: '[data-tour="binder-page"]',
    position: "below",
    padding: 4
  },
  {
    title: "Badges & Succès 🏅",
    desc: "Relevez des défis ! Collectez l'équipe complète d'un Champion d'Arène pour débloquer son badge. Des succès régionaux et globaux vous attendent aussi !",
    tab: "succes",
    target: '[data-tour="tabbar"]',
    position: "above",
    padding: 6
  },
  {
    title: "Sauvegardez votre progression 💾",
    desc: "Ce bouton exporte votre collection en fichier JSON. Pensez à sauvegarder régulièrement pour ne jamais perdre votre avancement !",
    tab: "dashboard",
    target: '[data-tour="export-btn"]',
    position: "above",
    padding: 6
  },
  {
    title: "Personnalisez votre classeur ⚙️",
    desc: "Configurez la taille de vos pages (9, 12 ou 16 cases), activez le regroupement par famille d'évolution, et changez le thème visuel !",
    tab: "settings",
    target: '[data-tour="page-format"]',
    position: "below",
    padding: 6
  },
  {
    title: "C'est parti ! 🚀",
    desc: "Vous êtes prêt ! Commencez par marquer vos cartes dans le Pokédex. Vous pouvez relancer ce guide à tout moment depuis les réglages.",
    tab: "pokedex",
    target: null,
    position: "center"
  }
];

function getRelativeRect(targetEl) {
  const shellEl = document.querySelector('.app-shell, .dev');
  const targetRect = targetEl.getBoundingClientRect();

  if (shellEl) {
    const shellRect = shellEl.getBoundingClientRect();
    return {
      top: targetRect.top - shellRect.top,
      left: targetRect.left - shellRect.left,
      width: targetRect.width,
      height: targetRect.height,
      bottom: shellRect.height - (targetRect.bottom - shellRect.top),
      right: shellRect.width - (targetRect.right - shellRect.left),
      shellWidth: shellRect.width,
      shellHeight: shellRect.height
    };
  }

  return {
    top: targetRect.top,
    left: targetRect.left,
    width: targetRect.width,
    height: targetRect.height,
    bottom: window.innerHeight - targetRect.bottom,
    right: window.innerWidth - targetRect.right,
    shellWidth: window.innerWidth,
    shellHeight: window.innerHeight
  };
}

export default function ProductTour({ step, onNext, onPrev, onClose, theme }) {
  const current = TOUR_STEPS[step];
  const [rect, setRect] = useState(null);
  const nextBtnRef = useRef(null);

  const target = current?.target || null;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    nextBtnRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!target) {
      const id = setTimeout(() => setRect(null), 0);
      return () => clearTimeout(id);
    }

    const measure = () => {
      const el = document.querySelector(target);
      if (el) {
        el.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        setRect(getRelativeRect(el));
      } else {
        setRect(null);
      }
    };

    const timer = setTimeout(measure, 180);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { capture: true, passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, { capture: true });
    };
  }, [step, target]);

  if (!current) return null;

  const isLast = step === TOUR_STEPS.length - 1;
  const isFirst = step === 0;
  const hasTarget = !!target && !!rect;
  const pad = current.padding || 8;

  // Single uniform backdrop via 4 non-overlapping panels around the spotlight (no double/triple box-shadow dimming)
  const backdropStyle = {
    position: 'absolute',
    background: 'rgba(0, 0, 0, 0.65)',
    zIndex: 1999,
    pointerEvents: 'auto',
    transition: 'opacity 220ms var(--ease-out)'
  };

  const getTooltipPosition = () => {
    if (!hasTarget) {
      return {
        position: 'absolute',
        top: '50%',
        left: 16,
        right: 16,
        transform: 'translateY(-50%)'
      };
    }

    const shellH = rect.shellHeight || window.innerHeight;
    const tooltipApproxH = 210;
    const margin = 12;
    const spaceAbove = rect.top - pad - margin;
    const spaceBelow = shellH - (rect.top + rect.height + pad + margin);

    const placeAbove =
      (current.position === 'above' && spaceAbove >= 140) ||
      (current.position !== 'below' && spaceAbove >= tooltipApproxH) ||
      spaceBelow < 140;

    if (placeAbove) {
      return {
        position: 'absolute',
        bottom: Math.max(12, shellH - rect.top + pad + margin),
        left: 16,
        right: 16
      };
    }

    return {
      position: 'absolute',
      top: Math.min(shellH - 220, rect.top + rect.height + pad + margin),
      left: 16,
      right: 16
    };
  };

  const tooltipPos = getTooltipPosition();

  const formatDesc = (text) =>
    text.split('\n').map((line, i) => (
      <React.Fragment key={i}>
        {i > 0 && <br />}
        {line}
      </React.Fragment>
    ));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Guide de découverte : ${current.title}`}
      style={{ position: 'absolute', inset: 0, zIndex: 1998, pointerEvents: 'none' }}
    >
      {hasTarget ? (
        <>
          {/* Spotlight outline ONLY (no 9999px box-shadow) */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: rect.top - pad,
              left: rect.left - pad,
              width: rect.width + pad * 2,
              height: rect.height + pad * 2,
              borderRadius: 14,
              border: `2px solid ${theme.accent}`,
              zIndex: 2000,
              pointerEvents: 'none',
              animation: 'spotlightRing 2s ease-in-out infinite',
              transition: 'all 0.25s ease'
            }}
          />

          {/* 4 clean non-overlapping backdrop panels */}
          <div
            onClick={onClose}
            style={{ ...backdropStyle, top: 0, left: 0, right: 0, height: Math.max(0, rect.top - pad) }}
          />
          <div
            onClick={onClose}
            style={{ ...backdropStyle, top: rect.top + rect.height + pad, left: 0, right: 0, bottom: 0 }}
          />
          <div
            onClick={onClose}
            style={{ ...backdropStyle, top: rect.top - pad, left: 0, width: Math.max(0, rect.left - pad), height: rect.height + pad * 2 }}
          />
          <div
            onClick={onClose}
            style={{ ...backdropStyle, top: rect.top - pad, left: rect.left + rect.width + pad, right: 0, height: rect.height + pad * 2 }}
          />
        </>
      ) : (
        <div
          onClick={onClose}
          style={{ ...backdropStyle, inset: 0 }}
        />
      )}

      {/* Tooltip Card */}
      <div
        key={step}
        style={{
          ...tooltipPos,
          background: 'var(--bg-elevated, #12121a)',
          border: `1.5px solid ${hexToRgba(theme.accent, 0.45)}`,
          borderRadius: 16,
          padding: '18px 20px 16px',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.72)',
          zIndex: 2002,
          animation: 'tourBubbleEnter 240ms var(--ease-out)',
          pointerEvents: 'auto'
        }}
      >
        {/* Step indicator + dots */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10
        }}>
          <div style={{
            fontSize: 11,
            fontWeight: 700,
            color: theme.accent,
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            fontVariantNumeric: 'tabular-nums'
          }}>
            Guide · {step + 1} / {TOUR_STEPS.length}
          </div>

          <div aria-hidden="true" style={{ display: 'flex', gap: 5 }}>
            {TOUR_STEPS.map((_, i) => (
              <div
                key={i}
                style={{
                  width: i === step ? 16 : 6,
                  height: 6,
                  borderRadius: 3,
                  background: i === step
                    ? theme.accent
                    : i < step
                      ? hexToRgba(theme.accent, 0.55)
                      : 'rgba(255, 255, 255, 0.16)',
                  transition: 'width 0.2s ease'
                }}
              />
            ))}
          </div>
        </div>

        <h2 style={{
          color: '#fff',
          fontSize: 17,
          fontWeight: 700,
          marginBottom: 8,
          lineHeight: 1.3
        }}>
          {current.title}
        </h2>

        <p style={{
          color: 'var(--text-secondary, rgba(255, 255, 255, 0.76))',
          fontSize: 13,
          lineHeight: 1.55,
          marginBottom: 18
        }}>
          {formatDesc(current.desc)}
        </p>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8
        }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted, rgba(255, 255, 255, 0.62))',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              padding: '8px 4px',
              minHeight: 40,
              fontFamily: 'inherit'
            }}
          >
            Passer
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            {!isFirst && (
              <button
                type="button"
                onClick={onPrev}
                style={{
                  background: 'var(--surface-2, rgba(255, 255, 255, 0.09))',
                  border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.14))',
                  color: '#fff',
                  padding: '9px 14px',
                  minHeight: 40,
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                ← Précédent
              </button>
            )}

            <button
              ref={nextBtnRef}
              type="button"
              onClick={onNext}
              className="interactive-card"
              style={{
                background: theme.accent,
                border: 'none',
                color: theme.accentFg || '#0a0a0f',
                padding: '9px 18px',
                minHeight: 40,
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              {isLast ? "C'est parti !" : "Suivant →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
