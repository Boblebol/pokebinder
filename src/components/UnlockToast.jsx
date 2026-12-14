import React from 'react';
import { hexToRgba } from '../utils/color.js';
import { TRAINER_PLACEHOLDER } from '../utils/assets.js';
import { useSwipeDismiss } from '../hooks/useSwipeDismiss.js';
import { usePresence } from '../hooks/usePresence.js';

/**
 * Dynamic Island / Sonner-inspired swipeable unlock toast.
 * Supports 1:1 swipe-up dismissal, smooth enter/exit presence, and visual stack depth.
 */
export default function UnlockToast({ toast, queueLength, theme, onView, onDismiss }) {
  const [renderedToast, setRenderedToast] = React.useState(toast);
  if (toast && toast.id !== renderedToast?.id) {
    setRenderedToast(toast);
  }

  const presence = usePresence(Boolean(toast), 190);
  const { targetRef, handlers } = useSwipeDismiss({
    direction: 'up',
    onDismiss
  });

  if (!presence.mounted || !renderedToast) return null;

  return (
    <div aria-live="polite" aria-atomic="true">
      {/* Subtle stacked depth card when multiple unlocks are queued (Sonner style) */}
      {queueLength > 1 && presence.phase === 'entered' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 'calc(env(safe-area-inset-top, 0px) + 34px)',
            left: 24,
            right: 24,
            height: 60,
            background: 'var(--bg-elevated, #12121a)',
            border: '1px solid var(--border-subtle, rgba(255,255,255,.11))',
            borderRadius: 14,
            opacity: 0.65,
            transform: 'scale(0.96)',
            zIndex: 1999,
            pointerEvents: 'none',
            transition: 'opacity 200ms var(--ease-out)'
          }}
        />
      )}

      <div
        key={renderedToast.id}
        ref={targetRef}
        {...handlers}
        role="status"
        className="ios-toast"
        data-phase={presence.phase}
        style={{
          position: 'absolute',
          top: 'calc(env(safe-area-inset-top, 0px) + 28px)',
          left: 14,
          right: 14,
          background: 'color-mix(in srgb, var(--bg-elevated, #12121a) 92%, transparent)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          border: `1.5px solid ${hexToRgba(renderedToast.color, 0.55)}`,
          borderRadius: 16,
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.65)',
          zIndex: 2000
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: hexToRgba(renderedToast.color, 0.18),
            border: `2px solid ${hexToRgba(renderedToast.color, 0.55)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
            flexShrink: 0,
            overflow: 'hidden'
          }}>
            {renderedToast.imageUrl ? (
              <img
                src={renderedToast.imageUrl}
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
              renderedToast.icon
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#fff', fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase' }}>
              {renderedToast.title}
              {queueLength > 1 && (
                <span style={{ marginLeft: 6, color: 'var(--text-muted, rgba(255,255,255,.62))' }}>
                  (+{queueLength - 1})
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
              {renderedToast.badgeImageUrl && (
                <img
                  src={renderedToast.badgeImageUrl}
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
                {renderedToast.subtitle}
              </span>
            </div>
          </div>
        </div>
        <div data-no-swipe="true" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => onView(renderedToast)}
            className="interactive-card"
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
            onClick={onDismiss}
            className="interactive-card"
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
    </div>
  );
}
