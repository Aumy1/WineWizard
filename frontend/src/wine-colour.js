// Display colours for the 3D bottle and glass. Purely illustrative: they make
// the models react to what the user enters, not measure a real wine's colour.

const liquids = {
  red: '#5b0f22',
  white: '#e6cf6a',
  'rosé': '#ec8b9b',
  rose: '#ec8b9b',
  'orange / skin-contact': '#d98a36',
};
const bottleGlass = { red: '#1d3a24', white: '#9fb38a', 'rosé': '#f1e9e4', rose: '#f1e9e4', 'orange / skin-contact': '#8a7a52' };

const key = colour => String(colour || '').trim().toLowerCase();

export function liquidColour(colour) { return liquids[key(colour)] || liquids.red; }
export function glassColour(colour) { return bottleGlass[key(colour)] || bottleGlass.red; }
export const isSparkling = type => key(type) === 'sparkling';

// UCI Wine "Color intensity" (~1.3–13) darkens the wine; "Hue" (~0.48–1.71)
// shifts it from brick (older, lower ratio) toward purple-red (higher ratio).
export function labLiquidColour(intensity, hue) {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const num = v => (v === '' || v === null || v === undefined ? NaN : Number(v));
  const i = Number.isFinite(num(intensity)) ? clamp((num(intensity) - 1.28) / (13 - 1.28), 0, 1) : .3;
  const h = Number.isFinite(num(hue)) ? clamp((num(hue) - .48) / (1.71 - .48), 0, 1) : .5;
  const degrees = (12 - 30 * h + 360) % 360; // 12° brick → 342° purple-red
  const lightness = 34 - 22 * i;
  return `hsl(${degrees.toFixed(0)}, ${(62 + 18 * i).toFixed(0)}%, ${lightness.toFixed(0)}%)`;
}
