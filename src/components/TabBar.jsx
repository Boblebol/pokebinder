import React from 'react';

function TabIcon({ id, active }) {
  const sw = active ? 2.1 : 1.7;
  const props = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: sw,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true
  };

  switch (id) {
    case 'pokedex':
      return (
        <svg {...props}>
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
      );
    case 'succes':
      return (
        <svg {...props}>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      );
    case 'binders':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'dashboard':
      return (
        <svg {...props}>
          <path d="M3 3v18h18" />
          <path d="M18 17V9" />
          <path d="M13 17V5" />
          <path d="M8 17v-3" />
        </svg>
      );
    case 'settings':
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
  }
}

const TABS = [
  { id: 'pokedex',   l: 'Pokédex' },
  { id: 'succes',    l: 'Succès' },
  { id: 'binders',   l: 'Classeurs' },
  { id: 'dashboard', l: 'Stats' },
  { id: 'settings',  l: 'Config' }
];

export default function TabBar({ tab, setTab, accent }) {
  return (
    <nav
      aria-label="Navigation principale"
      data-tour="tabbar"
      style={{
        minHeight: 62,
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
        background: 'var(--bg-elevated, #12121a)',
        borderTop: '1px solid var(--border-subtle, rgba(255, 255, 255, .11))',
        display: 'flex',
        alignItems: 'stretch',
        flexShrink: 0,
        position: 'relative',
        zIndex: 20
      }}
    >
      {TABS.map(t => {
        const on = tab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            aria-current={on ? 'page' : undefined}
            onClick={() => setTab(t.id)}
            className="interactive-card"
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              padding: '6px 4px 4px',
              minHeight: 54,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: on ? accent : 'var(--text-muted, rgba(255, 255, 255, .62))',
              fontFamily: 'inherit',
              position: 'relative'
            }}
          >
            <div style={{
              position: 'absolute',
              top: 0,
              width: 28,
              height: 3,
              borderRadius: '0 0 3px 3px',
              background: on ? accent : 'transparent',
              transition: 'background-color 0.2s'
            }} />
            <TabIcon id={t.id} active={on} />
            <span style={{
              fontSize: 11,
              fontWeight: on ? 700 : 500,
              letterSpacing: 0.1
            }}>
              {t.l}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
