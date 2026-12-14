import React from 'react';

export default function Lbl({ children, style }) {
  return (
    <div style={{
      fontSize: 11,
      color: 'var(--text-muted, rgba(255, 255, 255, .62))',
      fontWeight: 700,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      marginBottom: 10,
      ...style
    }}>
      {children}
    </div>
  );
}
