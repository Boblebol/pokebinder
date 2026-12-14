import React, { useState } from 'react';
import { TYPE_COLORS } from '../data/index.js';
import { hexToRgba } from '../utils/color.js';

function PkImgInner({ p, sz, xs, src, eager }) {
  const [status, setStatus] = useState('loading'); // 'loading' | 'loaded' | 'error'
  const tc = TYPE_COLORS[p.types[0]] || '#888888';
  const s = sz || 64;
  const pad = String(p.id).padStart(3, '0');

  if (status === 'error') {
    return (
      <div style={{
        width: s,
        height: s,
        flexShrink: 0,
        background: `linear-gradient(135deg, ${hexToRgba(tc, 0.75)}, ${hexToRgba(tc, 0.35)})`,
        borderRadius: s >= 100 ? 12 : 8,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...(xs || {})
      }}>
        <span style={{
          fontSize: Math.max(11, Math.round(s * 0.2)),
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: 'rgba(255, 255, 255, .92)'
        }}>
          #{pad}
        </span>
      </div>
    );
  }

  return (
    <div style={{
      width: s,
      height: s,
      flexShrink: 0,
      position: 'relative',
      ...(xs || {})
    }}>
      {status === 'loading' && (
        <div
          aria-hidden="true"
          className="skeleton-pulse"
          style={{
            position: 'absolute',
            inset: '12%',
            borderRadius: '50%'
          }}
        />
      )}
      <img
        src={src}
        alt={p.name}
        width={s}
        height={s}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: status === 'loaded' ? 1 : 0,
          transition: 'opacity 0.18s ease'
        }}
      />
    </div>
  );
}

export default function PkImg({ p, sz, xs, imgUrl, eager = false }) {
  const pad = String(p.id).padStart(3, '0');
  const src = imgUrl || `https://assets.pokemon.com/assets/cms2/img/pokedex/full/${pad}.png`;
  return <PkImgInner key={src} p={p} sz={sz} xs={xs} src={src} eager={eager} />;
}
