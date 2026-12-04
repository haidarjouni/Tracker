import { describe, expect, test } from '@jest/globals';
import { GLYPHS, MAIN_STROKE, SYMBOL_DOT, SYMBOL_HW, SYMBOL_STROKES, WORDMARK_HW, arcSegments, inkBox, type Prim } from '../logoGeometry';

describe('logo centrelines', () => {
  test('7 glyphs, 15 primitives', () => {
    expect(GLYPHS).toHaveLength(7);
    expect(GLYPHS.flat()).toHaveLength(15);
    expect(GLYPHS.map((g) => g.length)).toEqual([3, 2, 2, 1, 3, 2, 2]);
  });

  test('stems run top to bottom, bars left to right', () => {
    for (const p of [...SYMBOL_STROKES, ...GLYPHS.flat()]) {
      if (p.k !== 'line') continue;
      if (p.x1 === p.x2) expect(p.y1).toBeLessThan(p.y2);
      if (p.y1 === p.y2) expect(p.x1).toBeLessThan(p.x2);
    }
  });

  test('stroke widths', () => {
    expect(SYMBOL_HW).toBe(17.157);
    expect(WORDMARK_HW).toBe(11);
  });

  test('ink box matches tracker-horizontal.svg', () => {
    const s = inkBox(SYMBOL_STROKES, SYMBOL_HW);
    const w = inkBox(GLYPHS.flat(), WORDMARK_HW);
    const d = SYMBOL_DOT;
    const x0 = Math.min(s.x0, w.x0, d.cx - d.r);
    const y0 = Math.min(s.y0, w.y0, d.cy - d.r);
    const x1 = Math.max(s.x1, w.x1, d.cx + d.r);
    const y1 = Math.max(s.y1, w.y1, d.cy + d.r);
    expect(x0).toBeCloseTo(0, 1);
    expect(y0).toBeCloseTo(-0.2, 1);
    expect(x1).toBeCloseTo(1212.73, 1);
    expect(y1).toBeCloseTo(230.2, 1);
  });
});

const arcs = (g: Prim[]) => g.filter((p): p is Extract<Prim, { k: 'arc' }> => p.k === 'arc');

describe('arcs (launch.md §4.2)', () => {
  test('from angle and sweep of every arc', () => {
    expect(arcs(SYMBOL_STROKES).map((a) => [a.from, a.sweep])).toEqual([[180, -135]]);
    // t r a c k e r
    expect(GLYPHS.map((g) => arcs(g).map((a) => [a.from, a.sweep]))).toEqual([
      [[180, -135]],
      [[180, 100]],
      [[0, -360]],
      [[315, -270]],
      [],
      [[360, -315]],
      [[180, 100]],
    ]);
  });

  test('ring splits into two -180 halves, right to top to left to bottom', () => {
    expect(arcSegments(arcs(GLYPHS[2])[0])).toEqual([
      { from: 0, sweep: -180 },
      { from: -180, sweep: -180 },
    ]);
  });

  test('c splits into two -135 halves', () => {
    expect(arcSegments(arcs(GLYPHS[3])[0])).toEqual([
      { from: 315, sweep: -135 },
      { from: 180, sweep: -135 },
    ]);
  });

  test('arcs up to 180 stay whole', () => {
    expect(arcSegments(arcs(GLYPHS[0])[0])).toEqual([{ from: 180, sweep: -135 }]);
    expect(arcSegments(arcs(GLYPHS[1])[0])).toEqual([{ from: 180, sweep: 100 }]);
  });
});

describe('MAIN_STROKE (launch.md, main stroke)', () => {
  const ends = (p: Prim) => {
    if (p.k === 'line') return { a: { x: p.x1, y: p.y1 }, b: { x: p.x2, y: p.y2 }, len: Math.hypot(p.x2 - p.x1, p.y2 - p.y1) };
    const pt = (deg: number) => ({ x: p.cx + p.r * Math.cos((deg * Math.PI) / 180), y: p.cy + p.r * Math.sin((deg * Math.PI) / 180) });
    return { a: pt(p.from), b: pt(p.from + p.sweep), len: (p.r * Math.abs(p.sweep) * Math.PI) / 180 };
  };
  const [stem, bowl, tail] = MAIN_STROKE.map(ends);

  test('is continuous: stem end = arc start, arc end = tail start', () => {
    expect(stem.b.x).toBeCloseTo(bowl.a.x, 2);
    expect(stem.b.y).toBeCloseTo(bowl.a.y, 2);
    expect(bowl.b.x).toBeCloseTo(tail.a.x, 2);
    expect(bowl.b.y).toBeCloseTo(tail.a.y, 2);
  });

  test('segment lengths and trim fractions', () => {
    expect(stem.len).toBeCloseTo(134.81, 1);
    expect(bowl.len).toBeCloseTo(144.39, 1);
    expect(tail.len).toBeCloseTo(29.42, 1);
    const total = stem.len + bowl.len + tail.len;
    expect(stem.len / total).toBeCloseTo(0.4368, 3);
    expect((stem.len + bowl.len) / total).toBeCloseTo(0.9047, 3);
  });
});
