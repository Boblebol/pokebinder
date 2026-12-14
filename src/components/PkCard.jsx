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
        minWidth: 0,
        height: '100%'
      }}
    >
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
          minWidth: 0,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: '6px 6px 8px',
          fontFamily: 'inherit',
          color: 'inherit'
        }}
      >
        <div style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 2
        }}>
          <span style={{
            fontSize: 10,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--text-muted, rgba(255, 255, 255, 0.62))'
          }}>
            #{padId}
          </span>
        </div>

        <PkImg p={p} sz={62} eager={eager} />
        <div style={{
          marginTop: 4,
          marginBottom: 5,
          textAlign: 'center',
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--text-primary, #fff)',
          lineHeight: 1.25,
          minHeight: 28,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          wordBreak: 'break-word'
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

      {/* Full-width standalone status cycle button (no overflow on 3-col mobile or 4-digit IDs) */}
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
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          color: status ? sc.color : 'var(--text-muted, rgba(255, 255, 255, 0.68))',
          fontSize: 10,
          fontWeight: 700,
          background: status ? hexToRgba(sc.color, 0.14) : 'rgba(255, 255, 255, 0.04)',
          border: 'none',
          borderTop: `1px solid ${status ? hexToRgba(sc.color, 0.32) : 'var(--border-subtle, rgba(255, 255, 255, 0.09))'}`,
          borderBottom: `2.5px solid ${status ? sc.color : 'rgba(255, 255, 255, 0.08)'}`,
          padding: '6px 4px',
          minHeight: 30,
          cursor: 'pointer',
          fontFamily: 'inherit',
          lineHeight: 1,
          whiteSpace: 'nowrap'
        }}
      >
        <span key={status || 'none'} aria-hidden="true" className="status-pop" style={{ fontSize: 11 }}>{sc.icon}</span>
        <span>{sc.label}</span>
      </button>
    </article>
  );
});

export default PkCard;
