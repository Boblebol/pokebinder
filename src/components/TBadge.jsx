import React from 'react';
import { TYPE_COLORS, TYPE_TEXT_COLORS, TYPE_LABELS } from '../data/index.js';
import { hexToRgba } from '../utils/color.js';

export default function TBadge({ type, mult }) {
  const c = TYPE_COLORS[type] || '#888888';
  const fg = TYPE_TEXT_COLORS[type] || '#e2e8f0';
  const suffix = mult !== undefined ? ` \u00d7${mult}` : '';
  return (
    <span style={{
      background: hexToRgba(c, 0.2),
      color: fg,
      border: `1px solid ${hexToRgba(c, 0.38)}`,
      borderRadius: 5,
      padding: '2px 6px',
      fontSize: 10,
      fontWeight: 700,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      lineHeight: 1.4,
      whiteSpace: 'nowrap'
    }}>
      {TYPE_LABELS[type] || type}{suffix}
    </span>
  );
}
