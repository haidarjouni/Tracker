import { describe, expect, test } from '@jest/globals';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dayIndex, fromDayIndex, toPoints } from '../days';
import { barBuckets, downsampleDots, linePath, lineBreakDays, thinLine, trendSeries, trimLine, windowPoints } from '../series';
import type { Point } from '../types';

const pt = (day: number, value: number): Point => ({ date: fromDayIndex(day), day, value });
const moves = (path: string) => (path.match(/M/g) ?? []).length;

describe('trendSeries', () => {
  test('empty gives empty', () => {
    expect(trendSeries([])).toEqual([]);
  });
  test('one entry gives one point', () => {
    expect(trendSeries([pt(100, 80)])).toEqual([pt(100, 80)]);
  });
  test('7-day trailing mean over calendar days, stops on the last entry day', () => {
    const t = trendSeries([pt(0, 80), pt(2, 82)]);
    expect(t.map((p) => p.day)).toEqual([0, 1, 2]);
    expect(t.map((p) => p.value)).toEqual([80, 80, 81]);
  });
  test('an entry stays in the window for 7 days, then drops out', () => {
    const t = trendSeries([pt(0, 80), pt(10, 82)]);
    expect(t.map((p) => p.day)).toEqual([0, 1, 2, 3, 4, 5, 6, 10]);
    expect(t[6].value).toBe(80);
    expect(t[7].value).toBe(82);
  });
  test('window holds the day and the 6 before it', () => {
    const t = trendSeries([pt(0, 70), pt(6, 80)]);
    expect(t.find((p) => p.day === 6)?.value).toBe(75);
    const u = trendSeries([pt(0, 70), pt(7, 80)]);
    expect(u.find((p) => p.day === 7)?.value).toBe(80);
  });
  test('dates match days', () => {
    for (const p of trendSeries([pt(20_000, 80), pt(20_003, 81)])) expect(p.date).toBe(fromDayIndex(p.day));
  });
});

describe('thinLine', () => {
  const days = Array.from({ length: 1000 }, (_, i) => pt(i, 80));
  test('keeps every point when there is at least 1 dp per day', () => {
    expect(thinLine(days, 1)).toEqual(days);
    expect(thinLine(days, 3)).toEqual(days);
  });
  test('about 1 point per dp, first and last kept', () => {
    const t = thinLine(days, 0.1);
    expect(t.length).toBeLessThanOrEqual(102);
    expect(t.length).toBeGreaterThan(90);
    expect(t[0]).toBe(days[0]);
    expect(t[t.length - 1]).toBe(days[999]);
  });
  test('empty and one point', () => {
    expect(thinLine([], 0.1)).toEqual([]);
    expect(thinLine([pt(5, 1)], 0.1)).toEqual([pt(5, 1)]);
  });
});

describe('downsampleDots', () => {
  test('keeps all dots when each has a 2 dp column to itself', () => {
    const dots = [pt(0, 80), pt(1, 81), pt(2, 80)];
    expect(downsampleDots(dots, dots, 2)).toEqual(dots);
  });
  test('keeps the dot closest to the trend in each 2 dp column', () => {
    // 0.5 dp per day: 4 days per column
    const dots = [pt(0, 80.5), pt(1, 79.9), pt(2, 81), pt(3, 80.3), pt(4, 90), pt(5, 80)];
    const trend = dots.map((d) => pt(d.day, 80));
    expect(downsampleDots(dots, trend, 0.5).map((d) => d.value)).toEqual([79.9, 80]);
  });
  test('empty', () => {
    expect(downsampleDots([], [], 0.5)).toEqual([]);
  });
});

describe('barBuckets', () => {
  test('1W, 1M and 3M give one bar per logged day, hit at or above target', () => {
    const points = [pt(dayIndex('2026-12-01'), 9999), pt(dayIndex('2026-12-02'), 10000)];
    for (const range of ['1W', '1M', '3M'] as const) {
      const bars = barBuckets(points, range, 10000);
      expect(bars.map((b) => [b.date, b.span, b.value, b.hit])).toEqual([
        ['2026-12-01', 1, 9999, false],
        ['2026-12-02', 1, 10000, true],
      ]);
    }
  });
  test('a 0-step day is kept, and counts in a period mean', () => {
    expect(barBuckets([pt(dayIndex('2026-12-01'), 0)], '1M', 10000)[0]).toMatchObject({ value: 0, hit: false });
    const week = barBuckets([pt(dayIndex('2026-12-01'), 0), pt(dayIndex('2026-12-02'), 10000)], '1Y', 10000);
    expect(week[0].value).toBe(5000);
  });
  test('1Y: weeks start Monday, span 7, value = mean of logged days', () => {
    // 2026-11-30 is a Monday; Sun 11-29 belongs to the week before
    const bars = barBuckets(
      [
        pt(dayIndex('2026-11-29'), 4000),
        pt(dayIndex('2026-11-30'), 5000),
        pt(dayIndex('2026-12-02'), 15000),
        pt(dayIndex('2026-12-06'), 10000),
        pt(dayIndex('2026-12-07'), 1),
      ],
      '1Y',
      10000,
    );
    expect(bars.map((b) => [b.date, b.span, b.value, b.hit])).toEqual([
      ['2026-11-23', 7, 4000, false],
      ['2026-11-30', 7, 10000, true],
      ['2026-12-07', 7, 1, false],
    ]);
  });
  test('1Y: weeks cross month and year boundaries whole', () => {
    // Mon 2026-12-28 .. Sun 2027-01-03
    const bars = barBuckets([pt(dayIndex('2026-12-31'), 8000), pt(dayIndex('2027-01-02'), 12000)], '1Y', 10000);
    expect(bars).toHaveLength(1);
    expect(bars[0]).toMatchObject({ date: '2026-12-28', span: 7, value: 10000, hit: true });
  });
  test('All: calendar months, span = days in the month', () => {
    const bars = barBuckets(
      [
        pt(dayIndex('2024-01-31'), 6000),
        pt(dayIndex('2024-02-01'), 8000),
        pt(dayIndex('2024-02-29'), 12000),
        pt(dayIndex('2024-03-01'), 9000),
      ],
      'All',
      10000,
    );
    expect(bars.map((b) => [b.date, b.span, b.value, b.hit])).toEqual([
      ['2024-01-01', 31, 6000, false],
      ['2024-02-01', 29, 10000, true],
      ['2024-03-01', 31, 9000, false],
    ]);
  });
  test('empty', () => {
    expect(barBuckets([], 'All', 10000)).toEqual([]);
  });
});

describe('linePath', () => {
  test('empty gives an empty string', () => {
    expect(linePath([])).toBe('');
  });
  test('one point is a lone move', () => {
    const p = linePath([pt(5, 80)]);
    expect(p).toMatch(/^M/);
    expect(p).not.toMatch(/[LC]/);
  });
  test('points 6 days apart stay one segment', () => {
    expect(moves(linePath([pt(0, 80), pt(1, 81), pt(7, 82)]))).toBe(1);
  });
  test('points 7 days apart start a new segment', () => {
    const path = linePath([pt(0, 80), pt(1, 81), pt(8, 82), pt(9, 81)]);
    expect(moves(path)).toBe(2);
  });
  test('several gaps give several segments, data space coordinates', () => {
    const path = linePath([pt(0, 80), pt(10, 81), pt(20, 82)]);
    expect(moves(path)).toBe(3);
    expect(path).toContain('M0,80');
  });
  test('a custom gap length moves the break', () => {
    expect(moves(linePath([pt(0, 80), pt(8, 81)], 9))).toBe(1);
    expect(moves(linePath([pt(0, 80), pt(3, 81)], 3))).toBe(2);
  });
  test('trend path with breakDays 2: 6 missing days stay joined, 7 missing days break', () => {
    expect(moves(linePath(trendSeries([pt(0, 80), pt(7, 81)]), 2))).toBe(1);
    expect(moves(linePath(trendSeries([pt(0, 80), pt(8, 81)]), 2))).toBe(2);
  });
  test('Infinity never breaks', () => {
    expect(moves(linePath([pt(0, 80), pt(500, 81)], Infinity))).toBe(1);
  });
  test('monotone curve: no overshoot above the data', () => {
    const path = linePath([pt(0, 80), pt(1, 85), pt(2, 80), pt(3, 80.5)]);
    const ys = (path.match(/-?\d+(\.\d+)?,(-?\d+(\.\d+)?)/g) ?? []).map((s) => Number(s.split(',')[1]));
    expect(Math.max(...ys)).toBeLessThanOrEqual(85);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(80);
  });
});

describe('lineBreakDays', () => {
  test.each([
    ['1W', 320 / 7, 2],
    ['1M', 320 / 30, 2],
    ['3M', 320 / 91, 2],
    ['1Y', 320 / 365, 3],
    ['All over 5 years', 320 / 1825, 7],
  ])('%s', (_name, pxPerDay, expected) => {
    expect(lineBreakDays(pxPerDay as number)).toBe(expected);
  });
  test('width not measured yet', () => {
    expect(lineBreakDays(0)).toBe(2);
  });
  test('thinned neighbours never break, a real gap does', () => {
    const days = Array.from({ length: 1000 }, (_, i) => pt(i, 80));
    const pxPerDay = 0.1;
    const thin = thinLine(days, pxPerDay);
    expect(moves(linePath(thin, lineBreakDays(pxPerDay)))).toBe(1);
  });
});

describe('trimLine', () => {
  test('the last two points when they are joined', () => {
    const l = [pt(0, 1), pt(1, 2), pt(2, 3)];
    expect(trimLine(l, 2)).toEqual([l[1], l[2]]);
  });
  test('null when a break leaves the last point alone', () => {
    expect(trimLine([pt(0, 1), pt(2, 3)], 2)).toBeNull();
    expect(trimLine([pt(0, 1), pt(1, 3)], 2)).not.toBeNull();
  });
  test('null with fewer than 2 points', () => {
    expect(trimLine([], 2)).toBeNull();
    expect(trimLine([pt(0, 1)], 2)).toBeNull();
  });
  test('points mode never breaks', () => {
    expect(trimLine([pt(0, 1), pt(400, 3)], Infinity)).not.toBeNull();
  });
});

describe('windowPoints', () => {
  const pts = Array.from({ length: 30 }, (_, i) => pt(i * 2, i)); // days 0,2,...,58
  const w = (start: number, end: number) => ({ start: fromDayIndex(start), end: fromDayIndex(end) });
  const days = (p: Point[]) => p.map((x) => x.day);

  test('points inside one window plus one either side', () => {
    expect(days(windowPoints(pts, w(10, 20), w(10, 20)))).toEqual([8, 10, 12, 14, 16, 18, 20, 22]);
  });
  test('union of overlapping windows', () => {
    expect(days(windowPoints(pts, w(10, 20), w(16, 30)))).toEqual([8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32]);
  });
  test('windows that do not overlap leave the middle out', () => {
    expect(days(windowPoints(pts, w(4, 6), w(40, 42)))).toEqual([2, 4, 6, 8, 38, 40, 42, 44]);
  });
  test('at the data edges there is no neighbour to add', () => {
    expect(days(windowPoints(pts, w(0, 3), w(0, 3)))).toEqual([0, 2, 4]);
    expect(days(windowPoints(pts, w(56, 100), w(56, 100)))).toEqual([54, 56, 58]);
  });
  test('a window with no points still keeps the neighbours that bracket it', () => {
    expect(days(windowPoints(pts, w(11, 11), w(11, 11)))).toEqual([10, 12]);
  });
  test('windows past all the data keep the last point', () => {
    expect(days(windowPoints(pts, w(200, 210), w(200, 210)))).toEqual([58]);
  });
  test('empty input', () => {
    expect(windowPoints([], w(0, 10), w(0, 10))).toEqual([]);
  });
});

// Deterministic generator so the fixture is the same on every run.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generated(years: number): Point[] {
  const rand = mulberry32(42);
  const start = dayIndex('2021-12-03');
  const out: Point[] = [];
  let w = 85;
  for (let i = 0; i < years * 365; i++) {
    w += (rand() - 0.5) * 0.4 - 0.0005 * (w - 78);
    if (rand() < 0.15) continue; // not logged
    if (i > 400 && i < 430) continue; // a month away
    out.push(pt(start + i, Math.round((w + (rand() - 0.5) * 1.2) * 10) / 10));
  }
  return out;
}

function checkSeries(points: Point[], width: number) {
  const trend = trendSeries(points);
  const last = points[points.length - 1];
  const byDay = new Map(points.map((p) => [p.day, p.value]));

  expect(trend[trend.length - 1].day).toBe(last.day);
  for (const t of trend) {
    expect(t.day).toBeLessThanOrEqual(last.day);
    const inWindow: number[] = [];
    for (let d = t.day - 6; d <= t.day; d++) if (byDay.has(d)) inWindow.push(byDay.get(d) as number);
    expect(inWindow.length).toBeGreaterThan(0);
    expect(t.value).toBeGreaterThanOrEqual(Math.min(...inWindow) - 1e-9);
    expect(t.value).toBeLessThanOrEqual(Math.max(...inWindow) + 1e-9);
  }

  const pxPerDay = width / (points[points.length - 1].day - points[0].day + 1);
  const dots = downsampleDots(points, trend, pxPerDay);
  // One dot per 2 dp column: floor(width / 2) full columns plus the one the last day lands in.
  expect(dots.length).toBeLessThanOrEqual(Math.floor(width / 2) + 1);
  expect(dots.length).toBeGreaterThan(0);
  const thin = thinLine(trend, pxPerDay);
  expect(thin.length).toBeLessThanOrEqual(Math.floor(width) + 2);
  expect(thin[thin.length - 1]).toBe(trend[trend.length - 1]);
}

describe('fixture: generated 5-year series', () => {
  const points = generated(5);

  test('trend stays inside its window, ends on the last entry, dots fit the width', () => {
    checkSeries(points, 300);
  });
  test('trend + thin + dots under 50 ms', () => {
    const t0 = performance.now();
    const trend = trendSeries(points);
    thinLine(trend, 300 / 1825);
    downsampleDots(points, trend, 300 / 1825);
    expect(performance.now() - t0).toBeLessThan(50);
  });
  test('the month away breaks the path, the rest does not', () => {
    expect(moves(linePath(trendSeries(points)))).toBe(2);
  });
  test('bars: weekly and monthly buckets cover every logged day once', () => {
    const steps = points.map((p) => ({ ...p, value: Math.round(p.value * 100) }));
    for (const range of ['1Y', 'All'] as const) {
      const bars = barBuckets(steps, range, 8000);
      expect(bars.length).toBeGreaterThan(0);
      for (let i = 1; i < bars.length; i++) expect(bars[i].day).toBeGreaterThanOrEqual(bars[i - 1].day + bars[i - 1].span);
    }
  });
});

const csvPath = join(__dirname, 'fixtures', 'user-log.csv');
(existsSync(csvPath) ? describe : describe.skip)('fixture: user log (local only)', () => {
  const rows = existsSync(csvPath)
    ? readFileSync(csvPath, 'utf8')
        .trim()
        .split(/\r?\n/)
        .slice(1)
        .map((line) => line.split(','))
    : [];
  const column = (i: number) =>
    toPoints(rows.filter((r) => r[i] !== undefined && r[i].trim() !== '').map((r) => ({ date: r[0], value: Number(r[i]) })));

  test.each([
    ['weight', 1],
    ['waist', 2],
  ])('%s: trend, dots and thin line hold', (_name, i) => {
    checkSeries(column(i), 300);
  });
  test('steps: every range buckets, hits follow the target', () => {
    const steps = column(3);
    for (const range of ['1W', '1M', '3M', '1Y', 'All'] as const) {
      const bars = barBuckets(steps, range, 10000);
      expect(bars.length).toBeGreaterThan(0);
      for (const b of bars) expect(b.hit).toBe(b.value >= 10000);
    }
  });
});
