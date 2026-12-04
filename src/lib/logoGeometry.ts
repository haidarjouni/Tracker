// Logo centrelines in lockup units (design/logo/build_logo.py: symbol_raw + fit, glyphs, KERN, lockups; the
// space of tracker-horizontal.svg before its viewBox padding). Regenerate from the script, never hand-edit.
// Angles are screen degrees (y down), sweep = a2 - a1 as in the script; a path starts at `from` and its
// direction is the pen direction.
export type Prim =
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { k: 'arc'; cx: number; cy: number; r: number; from: number; sweep: number };

const line = (x1: number, y1: number, x2: number, y2: number): Prim => ({ k: 'line', x1, y1, x2, y2 });
const arc = (cx: number, cy: number, r: number, from: number, sweep: number): Prim => ({ k: 'arc', cx, cy, r, from, sweep });

export const SYMBOL_HW = 17.157;
export const WORDMARK_HW = 11;

// Crossbar, stem, bowl, rising tail (the guide). The dot is a filled circle.
export const SYMBOL_STROKES: Prim[] = [
  line(17.157, 80.685, 125.004, 80.685),
  line(63.728, 16.957, 63.728, 151.766),
  arc(125.004, 151.766, 61.277, 180, -135),
  line(168.333, 195.095, 189.131, 174.297),
];
// The pen's two inked strokes: the crossbar, then stem + bowl + tail as one continuous path (the stem ends where
// the arc starts, the arc ends where the tail starts), so one trim draws it with one round cap and no seams.
export const BAR_STROKE: Prim = SYMBOL_STROKES[0];
export const MAIN_STROKE: Prim[] = SYMBOL_STROKES.slice(1);
export const SYMBOL_DOT = { cx: 228.994, cy: 134.434, r: 22.06 };

// t r a c k e r. Drawn as one piece, never trimmed.
export const GLYPHS: Prim[][] = [
  [line(342.391, 80, 394.391, 80), line(362.391, 36, 362.391, 160), arc(402.391, 160, 40, 180, -135)],
  [line(474.675, 80, 474.675, 200), arc(518.675, 124, 44, 180, 100)],
  // the ring is one 360 degree sweep: right, top, left, bottom
  [arc(620.316, 140, 60, 0, -360), line(680.316, 80, 680.316, 200)],
  [arc(784.316, 140, 60, 315, -270)],
  [line(872.742, 30, 872.742, 200), line(936.742, 80, 872.742, 144), line(898.742, 118, 946.085, 200)],
  [line(984.085, 140, 1104.085, 140), arc(1044.085, 140, 60, 360, -315)],
  [line(1150.085, 80, 1150.085, 200), arc(1194.085, 124, 44, 180, 100)],
];

export const SYMBOL_CENTER = { x: 125.53, y: 115 };
export const WORDMARK_CENTER = { x: 772.06, y: 115 };

// Ink box of a primitive list, sampled like build_logo.py `bbox` (each point grown by the stroke half-width).
export function inkBox(prims: Prim[], hw: number) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (x: number, y: number, rad: number) => {
    x0 = Math.min(x0, x - rad);
    y0 = Math.min(y0, y - rad);
    x1 = Math.max(x1, x + rad);
    y1 = Math.max(y1, y + rad);
  };
  for (const p of prims) {
    if (p.k === 'line') {
      add(p.x1, p.y1, hw);
      add(p.x2, p.y2, hw);
      continue;
    }
    const lo = Math.min(p.from, p.from + p.sweep);
    const span = Math.abs(p.sweep);
    for (let i = 0; i <= 90; i++) {
      const a = ((lo + (span * i) / 90) * Math.PI) / 180;
      add(p.cx + p.r * Math.cos(a), p.cy + p.r * Math.sin(a), hw);
    }
  }
  return { x0, y0, x1, y1 };
}

// An arc as sweeps of at most 180 degrees, in pen order. One 360 degree sweep would become an oval in Skia and
// lose its direction; halves chained on one contour keep it.
export function arcSegments(p: Extract<Prim, { k: 'arc' }>) {
  const n = Math.ceil(Math.abs(p.sweep) / 180);
  return Array.from({ length: n }, (_, i) => ({ from: p.from + (i * p.sweep) / n, sweep: p.sweep / n }));
}
