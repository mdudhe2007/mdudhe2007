// Shared design tokens for every SVG in this profile.
// Used by tools/build-assets.mjs (static art) and scripts/generate-stats.mjs (live stats).
// Change a value here, re-run both scripts, and the whole profile stays consistent.

export const T = {
  // surfaces
  bg0: '#0A0D14',      // deep charcoal
  bg1: '#0F1422',      // deep navy
  surface: '#131A2A',  // dark slate panel
  surface2: '#182035',
  border: '#252F48',
  borderHi: '#3A4670',

  // text
  text: '#E9EDF7',
  muted: '#8C96AD',
  faint: '#5B6580',

  // accents (restrained: one blue-violet family + one cyan highlight)
  indigo: '#6B78FF',
  violet: '#A47BFF',
  cyan: '#5FD3E4',

  sans: "Inter, 'Segoe UI', 'Helvetica Neue', Roboto, Arial, sans-serif",
  mono: "'JetBrains Mono', SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
};

// Ramp used for language bars — stays inside the palette instead of
// GitHub's rainbow linguist colours.
export const RAMP = ['#6B78FF', '#8C7BFF', '#A47BFF', '#5FD3E4', '#4A9ED0', '#3F5AA6', '#4A5170'];

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Respect users who ask the OS for less motion.
export const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';

// Isometric slab (2:1 projection). Returns three polygons: top, left, right.
export function slab(cx, cy, w, t) {
  const h = w / 2;
  const p = (pts) => pts.map(([x, y]) => `${+x.toFixed(1)},${+y.toFixed(1)}`).join(' ');
  return {
    top: p([[cx, cy - h], [cx + w, cy], [cx, cy + h], [cx - w, cy]]),
    left: p([[cx - w, cy], [cx, cy + h], [cx, cy + h + t], [cx - w, cy + t]]),
    right: p([[cx, cy + h], [cx + w, cy], [cx + w, cy + t], [cx, cy + h + t]]),
  };
}
