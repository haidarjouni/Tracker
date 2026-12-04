import { describe, expect, test } from '@jest/globals';
import { dayIndex } from '../days';
import { barsYScale, chartYScale, rangeWindow, toMatrix, xTicks, yScale } from '../scales';
import type { Range } from '../types';

const TODAY = '2026-12-03';

describe('rangeWindow', () => {
  test('fixed ranges end today and cover 7 / 30 / 91 / 365 days inclusive', () => {
    const span = (r: Range) => {
      const w = rangeWindow(r, TODAY, '2020-01-01');
      expect(w.end).toBe(TODAY);
      return dayIndex(w.end) - dayIndex(w.start) + 1;
    };
    expect(span('1W')).toBe(7);
    expect(span('1M')).toBe(30);
    expect(span('3M')).toBe(91);
    expect(span('1Y')).toBe(365);
  });
  test('All starts at the first entry', () => {
    expect(rangeWindow('All', TODAY, '2026-10-09')).toEqual({ start: '2026-10-09', end: TODAY });
  });
  test('All is at least 7 days, also with no entries or an entry today', () => {
    expect(rangeWindow('All', TODAY, null).start).toBe('2026-11-27');
    expect(rangeWindow('All', TODAY, TODAY).start).toBe('2026-11-27');
    expect(rangeWindow('All', TODAY, '2026-12-01').start).toBe('2026-11-27');
  });
});

describe('yScale', () => {
  test('flat data within float noise still gets a span', () => {
    for (const values of [[82.4, 82.4, 82.4], [82.4, 82.39999999999999]]) {
      const y = yScale(values, null);
      expect(y.max - y.min).toBeGreaterThanOrEqual(2);
    }
  });

  const expectNice = (y: ReturnType<typeof yScale>, values: number[]) => {
    expect(y.ticks).toHaveLength(3);
    for (const t of y.ticks) {
      expect(t).toBeGreaterThanOrEqual(y.min);
      expect(t).toBeLessThanOrEqual(y.max);
    }
    expect(y.min).toBeLessThan(Math.min(...values));
    expect(y.max).toBeGreaterThan(Math.max(...values));
  };

  test('pads the data, rounds to nice numbers, gives 3 ticks', () => {
    const values = [80.1, 81.4, 82.2, 81.0];
    const y = yScale(values, null);
    expectNice(y, values);
    expect(y.goal).toBeNull();
    expect(y.ticks).toEqual([80, 81, 82]);
  });
  test('always exactly 3 ticks over many spans', () => {
    for (let i = 1; i <= 200; i++) {
      const lo = 20 + i * 0.37;
      const y = yScale([lo, lo + i * 0.013 + 0.01], null);
      expect(y.ticks).toHaveLength(3);
    }
  });
  test('flat data (one value, or all equal) gets ±1 around the value', () => {
    for (const values of [[75], [75, 75, 75]]) {
      const y = yScale(values, null);
      expect(y.min).toBeLessThanOrEqual(73.8);
      expect(y.max).toBeGreaterThanOrEqual(76.2);
      expect(y.ticks).toHaveLength(3);
    }
  });
  test('goal near the data joins the domain', () => {
    const y = yScale([80, 82], 79);
    expect(y.goal).toBe('line');
    expect(y.min).toBeLessThan(79);
  });
  test('goal exactly one data span away still joins', () => {
    expect(yScale([80, 82], 78).goal).toBe('line');
    expect(yScale([80, 82], 84).goal).toBe('line');
  });
  test('goal far below is pinned to the bottom and stays out of the domain', () => {
    const y = yScale([80, 82], 70);
    expect(y.goal).toBe('pinnedBottom');
    expect(y.min).toBeGreaterThan(70);
  });
  test('goal far above is pinned to the top', () => {
    const y = yScale([80, 82], 95);
    expect(y.goal).toBe('pinnedTop');
    expect(y.max).toBeLessThan(95);
  });
  test('goal on flat data uses the padded span', () => {
    expect(yScale([75], 76.5).goal).toBe('line');
    expect(yScale([75], 80).goal).toBe('pinnedTop');
  });
  test('no values: still a usable domain', () => {
    expect(yScale([], null).ticks).toHaveLength(3);
    const y = yScale([], 78);
    expect(y.goal).toBe('line');
    expect(y.min).toBeLessThan(78);
    expect(y.max).toBeGreaterThan(78);
  });
});

describe('non-finite input', () => {
  const sane = (y: ReturnType<typeof yScale>) => {
    expect(Number.isFinite(y.min)).toBe(true);
    expect(Number.isFinite(y.max)).toBe(true);
    expect(y.max).toBeGreaterThan(y.min);
    expect(y.ticks).toHaveLength(3);
  };
  test('yScale returns for NaN, Infinity and a non-finite goal', () => {
    sane(yScale([NaN, 80], null));
    sane(yScale([80, 81], NaN));
    sane(yScale([Infinity], null));
    sane(yScale([-Infinity, 80], Infinity));
    sane(yScale([NaN], NaN));
  });
  test('a non-finite goal counts as no goal', () => {
    expect(yScale([80, 81], NaN)).toEqual(yScale([80, 81], null));
    expect(barsYScale([5], Infinity)).toEqual(barsYScale([5], null));
  });
  test('a non-finite value is ignored', () => {
    expect(yScale([NaN, 80, 81], null)).toEqual(yScale([80, 81], null));
  });
  test('values too large to pad fall back to a fixed scale', () => {
    expect(yScale([-Number.MAX_VALUE, Number.MAX_VALUE], null)).toEqual({ min: 0, max: 1, ticks: [0, 0.5, 1], goal: null });
  });
  test('barsYScale returns for non-finite values', () => {
    sane(barsYScale([5], Infinity));
    sane(barsYScale([NaN, Infinity], 10000));
  });
  test('large arrays do not overflow the stack', () => {
    const big = Array.from({ length: 300_000 }, (_, i) => 80 + (i % 7));
    sane(yScale(big, null));
    sane(barsYScale(big, null));
  });
  test('xTicks and rangeWindow survive a malformed date', () => {
    expect(xTicks('All', '2025-ab-01', '2026-12-01')).toEqual([]);
    expect(xTicks('1W', '2026-11-27', 'nope')).toEqual([]);
    const w = rangeWindow('All', '2026-12-03', '2025-ab-01');
    expect(w).toEqual({ start: '2026-11-27', end: '2026-12-03' });
  });
});

describe('toMatrix', () => {
  const window = { start: '1970-01-11', end: '1970-01-20' }; // days 10..19, 10 days
  const y = { min: 0, max: 100, ticks: [0, 50, 100], goal: null };
  const plot = { width: 200, height: 184 };
  const m = toMatrix(window, y, plot);

  test('x domain is [start - 0.5, end + 0.5]', () => {
    expect(m.sx * 9.5 + m.tx).toBeCloseTo(0);
    expect(m.sx * 19.5 + m.tx).toBeCloseTo(200);
  });
  test('y max at the top, min at the bottom', () => {
    expect(m.sy * 100 + m.ty).toBeCloseTo(0);
    expect(m.sy * 0 + m.ty).toBeCloseTo(184);
  });
});

describe('toMatrix inset', () => {
  const ranges: [Range, string | null][] = [
    ['1W', null],
    ['1M', null],
    ['3M', null],
    ['1Y', null],
    ['All', '2020-03-01'],
  ];
  const y = { min: 0, max: 10, ticks: [0, 5, 10], goal: null };
  test.each(ranges)('%s: first and last day centres sit at least 7 dp from the edges', (range, first) => {
    const w = rangeWindow(range, TODAY, first);
    const m = toMatrix(w, y, { width: 320, height: 184, inset: 8 });
    expect(m.sx * dayIndex(w.start) + m.tx).toBeGreaterThanOrEqual(7);
    expect(m.sx * dayIndex(w.end) + m.tx).toBeLessThanOrEqual(320 - 7);
  });
  test('the x domain edges map to the inset', () => {
    const w = { start: '1970-01-11', end: '1970-01-20' };
    const m = toMatrix(w, y, { width: 200, height: 100, inset: 10 });
    expect(m.sx * 9.5 + m.tx).toBeCloseTo(10);
    expect(m.sx * 19.5 + m.tx).toBeCloseTo(190);
  });
  test('inset defaults to 0', () => {
    const w = { start: '1970-01-11', end: '1970-01-20' };
    expect(toMatrix(w, y, { width: 200, height: 100 })).toEqual(toMatrix(w, y, { width: 200, height: 100, inset: 0 }));
  });
});

describe('barsYScale', () => {
  test.each([150, 800, 3000, 9000, 12000])('max %i: 3 non-negative ticks, with and without a 10000 goal', (max) => {
    for (const goal of [10000, null]) {
      const y = barsYScale([0, max / 2, max], goal);
      expect(y.ticks).toHaveLength(3);
      for (const t of y.ticks) {
        expect(t).toBeGreaterThanOrEqual(0);
        expect(t).toBeGreaterThanOrEqual(y.min);
        expect(t).toBeLessThanOrEqual(y.max);
      }
      expect(y.min).toBe(0);
      expect(y.max).toBeGreaterThan(max);
    }
  });
  test('goal rule: near joins, far above is pinned', () => {
    expect(barsYScale([9000], 10000).goal).toBe('line');
    expect(barsYScale([9000], 10000).max).toBeGreaterThanOrEqual(10000);
    expect(barsYScale([150], 10000).goal).toBe('pinnedTop');
    expect(barsYScale([150], 10000).max).toBeLessThan(10000);
    expect(barsYScale([3000], null).goal).toBeNull();
  });
  test('no values: the domain is [0, goal] so the target line shows', () => {
    const y = barsYScale([], 10000);
    expect(y.goal).toBe('line');
    expect(y.min).toBe(0);
    expect(y.max).toBeGreaterThanOrEqual(10000);
    expect(y.ticks).toHaveLength(3);
  });
  test('no values and no goal, or all zeros: still 3 ticks, never below 0', () => {
    for (const y of [barsYScale([], null), barsYScale([0, 0], null)]) {
      expect(y.ticks).toHaveLength(3);
      expect(Math.min(...y.ticks)).toBeGreaterThanOrEqual(0);
      expect(y.min).toBe(0);
    }
  });
});

describe('chartYScale', () => {
  test('bars with data use the bars scale', () => {
    expect(chartYScale('bars', [5000], [4000], 10000, true)).toEqual(barsYScale([5000, 4000], 10000));
  });
  test('bars with no data in view: [0, goal]', () => {
    expect(chartYScale('bars', [], [], 10000, false)).toEqual(barsYScale([], 10000));
  });
  test('line mode covers values and trend; points mode only values', () => {
    expect(chartYScale('line', [80], [70], null, true)).toEqual(yScale([80, 70], null));
    expect(chartYScale('points', [80], [70], null, true)).toEqual(yScale([80], null));
  });
  test('line and points with no data: domain around the goal', () => {
    expect(chartYScale('line', [80], [], 78, false)).toEqual(yScale([], 78));
  });
});

describe('xTicks', () => {
  const labels = (r: Range, start: string, end: string) => xTicks(r, start, end, 'en-GB').map((t) => t.label);

  test('1W: weekdays, every other day ending today', () => {
    expect(labels('1W', '2026-11-27', TODAY)).toEqual(['Fri', 'Sun', 'Tue', 'Thu']);
  });
  test('1M: day and month every 7 days ending today', () => {
    expect(labels('1M', '2026-11-04', TODAY)).toEqual(['5 Nov', '12 Nov', '19 Nov', '26 Nov', '3 Dec']);
  });
  test('3M: month starts', () => {
    expect(labels('3M', '2026-09-04', TODAY)).toEqual(['Oct', 'Nov', 'Dec']);
  });
  test('1Y: every second month start, counted back from the latest', () => {
    expect(labels('1Y', '2025-12-04', TODAY)).toEqual(['Feb', 'Apr', 'Jun', 'Aug', 'Oct', 'Dec']);
  });
  test('All over 2+ years: years at 1 Jan', () => {
    expect(labels('All', '2022-01-15', TODAY)).toEqual(['2023', '2024', '2025', '2026']);
  });
  test('All over 10 years: years thinned to at most 6', () => {
    const l = labels('All', '2016-03-01', TODAY);
    expect(l.length).toBeLessThanOrEqual(6);
    expect(l[l.length - 1]).toBe('2026');
  });
  test('All under 2 years: month and year, thinned to at most 6', () => {
    // en-US: en-GB spells September "Sept".
    const l = xTicks('All', '2025-06-10', TODAY, 'en-US').map((t) => t.label);
    expect(l).toEqual(['Sep 25', 'Dec 25', 'Mar 26', 'Jun 26', 'Sep 26', 'Dec 26']);
  });
  test('All with too few month starts: 5 evenly spaced days', () => {
    const l = labels('All', '2026-10-09', TODAY);
    expect(l).toHaveLength(5);
    expect(l[0]).toBe('9 Oct');
    expect(l[4]).toBe('3 Dec');
    const t = xTicks('All', '2026-11-27', TODAY, 'en-GB');
    expect(new Set(t.map((x) => x.day)).size).toBe(5);
  });
  test('ticks are ascending, inside the window, and 3-6 per range', () => {
    const cases: [Range, string][] = [
      ['1W', '2026-11-27'],
      ['1M', '2026-11-04'],
      ['3M', '2026-09-04'],
      ['1Y', '2025-12-04'],
      ['All', '2026-10-09'],
      ['All', '2025-06-10'],
      ['All', '2022-01-15'],
    ];
    for (const [r, start] of cases) {
      const t = xTicks(r, start, TODAY, 'en-GB');
      expect(t.length).toBeGreaterThanOrEqual(3);
      expect(t.length).toBeLessThanOrEqual(6);
      for (let i = 0; i < t.length; i++) {
        expect(t[i].day).toBeGreaterThanOrEqual(dayIndex(start));
        expect(t[i].day).toBeLessThanOrEqual(dayIndex(TODAY));
        if (i > 0) expect(t[i].day).toBeGreaterThan(t[i - 1].day);
      }
    }
  });
});
