import React from 'react';

export default function Card({ children, style, className }) {
  return (
    <div
      className={className}
      style={{
        background: 'var(--surface-1, rgba(255, 255, 255, .05))',
        borderRadius: 'var(--radius-md, 12px)',
        padding: 14,
        border: '1px solid var(--border-subtle, rgba(255, 255, 255, .11))',
        ...style
      }}
    >
      {children}
    </div>
  );
}
