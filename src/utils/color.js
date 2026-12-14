/**
 * Convertit une couleur HEX en format RGBA avec l'opacité spécifiée.
 */
export function hexToRgba(hex, opacity) {
  let h = String(hex || '#888888').replace('#', '').trim();
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  const parseChannel = (slice) => {
    const value = parseInt(slice, 16);
    return Number.isNaN(value) ? 128 : value;
  };
  const r = parseChannel(h.slice(0, 2));
  const g = parseChannel(h.slice(2, 4));
  const b = parseChannel(h.slice(4, 6));
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
