// Colour matching in CIELAB, where straight-line distance (ΔE76) tracks how different
// two colours look far better than distance in RGB. public.hex_to_lab() in the
// feed-search migration is the same conversion; tests/db/search.test.ts checks they agree.

export type Lab = [L: number, a: number, b: number];

/** Within this ΔE of a wanted colour, an edit counts as a match. */
export const COLOUR_RADIUS = 25;
/** Added to the distance per rank, so an edit's dominant colour counts most. */
export const RANK_PENALTY = 2;

export const HEX_RE = /^#?[0-9a-f]{6}$/i;

export function normaliseHex(hex: string): string | null {
  return HEX_RE.test(hex) ? "#" + hex.replace("#", "").toUpperCase() : null;
}

/** sRGB hex → CIELAB (D65 white). */
export function hexToLab(hex: string): Lab {
  const h = hex.replace("#", "");
  const lin = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const [r, g, b] = lin;
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE(a: Lab, b: Lab): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * How far an edit's colours are from the wanted ones: for each wanted colour, the
 * nearest of the edit's colours (plus RANK_PENALTY per rank), averaged. Null when no
 * colour of the edit is within COLOUR_RADIUS of any wanted colour.
 */
export function colourDistance(wanted: string[], edit: string[]): number | null {
  const ws = wanted.map(hexToLab);
  const es = edit.slice(0, 5).map((hex, rank) => ({ lab: hexToLab(hex), rank }));
  if (!ws.length || !es.length) return null;
  const near = ws.some((w) => es.some((e) => deltaE(w, e.lab) <= COLOUR_RADIUS));
  if (!near) return null;
  const per = ws.map((w) => Math.min(...es.map((e) => deltaE(w, e.lab) + RANK_PENALTY * e.rank)));
  return per.reduce((s, d) => s + d, 0) / per.length;
}
