import React from 'react';
import PkImg from './PkImg.jsx';
import TBadge from './TBadge.jsx';
import { STATUS_CONFIG } from '../data/index.js';
import { hexToRgba } from '../utils/color.js';

const PkCard = React.memo(function PkCard({ p, status, onTap, onStatusCycle, isFirst, eager }) {
  const sc = STATUS_CONFIG[status] || STATUS_CONFIG[null];
  const padId = String(p.id).padStart(3, '0');

  return (
    <article
      id={`pk-card-${p.id}`}
      data-tour={isFirst ? 'first-card' : undefined}
      className="pk-card-item"
      style={{
        background: 'var(--surface-1, rgba(255, 255, 255, 0.05))',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.11))',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}
    >
      {/* Top row: #ID + standalone status cycle button (no nested interactive elements) */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 6px 2px',
        gap: 4
      }}>
        <span style={{
          fontSize: 11,
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
          color: 'var(--text-muted, rgba(255, 255, 255, 0.62))'
        }}>
          #{padId}
        </span>

        <button
          type="button"
          data-tour={isFirst ? 'status-btn' : undefined}
          aria-label={`Statut de ${p.name} : ${sc.label}. Appuyer pour changer`}
          onClick={() => {
            if (onStatusCycle) {
              const next = !status ? 'en main' : status === 'en main' ? 'rangé' : null;
              onStatusCycle(p.id, next);
            }
          }}
          className="interactive-card"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            color: status ? sc.color : 'var(--text-muted, rgba(255, 255, 255, 0.62))',
            fontSize: 10,
            fontWeight: 700,
            background: status ? hexToRgba(sc.color, 0.14) : 'rgba(255, 255, 255, 0.06)',
            border: `1px solid ${status ? hexToRgba(sc.color, 0.35) : 'rgba(255, 255, 255, 0.12)'}`,
            borderRadius: 12,
            padding: '4px 7px',
            minHeight: 28,
            cursor: 'pointer',
            fontFamily: 'inherit',
            lineHeight: 1
          }}
        >
          <span aria-hidden="true" style={{ fontSize: 11 }}>{sc.icon}</span>
          <span>{sc.label}</span>
        </button>
      </div>

      {/* Main clickable body opening Pokémon detail */}
      <button
        type="button"
        onClick={() => onTap(p)}
        aria-label={`Ouvrir la fiche de ${p.name} (#${padId})`}
        className="interactive-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          flex: 1,
          width: '100%',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: '2px 6px 8px',
          fontFamily: 'inherit',
          color: 'inherit'
        }}
      >
        <PkImg p={p} sz={64} eager={eager} />
        <div style={{
          marginTop: 4,
          marginBottom: 5,
          textAlign: 'center',
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--text-primary, #fff)',
          lineHeight: 1.25,
          minHeight: 28,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {p.name}
        </div>
        <div style={{
          display: 'flex',
          gap: 3,
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          {p.types.map(t => (
            <TBadge key={t} type={t} />
          ))}
        </div>
      </button>

      <div style={{ height: 3, background: status ? sc.color : 'rgba(255,255,255,0.08)' }} />
    </article>
  );
});

export default PkCard;
