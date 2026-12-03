import { describe, expect, test } from '@jest/globals';
import { dayIndex, fromDayIndex, toPoints } from '../days';

describe('dayIndex / fromDayIndex', () => {
  test('epoch is day 0', () => {
    expect(dayIndex('1970-01-01')).toBe(0);
    expect(dayIndex('1970-01-02')).toBe(1);
    expect(dayIndex('1969-12-31')).toBe(-1);
  });
  test('consecutive days differ by 1 across month, year and leap boundaries', () => {
    expect(dayIndex('2024-03-01') - dayIndex('2024-02-29')).toBe(1);
    expect(dayIndex('2024-02-29') - dayIndex('2024-02-28')).toBe(1);
    expect(dayIndex('2027-01-01') - dayIndex('2026-12-31')).toBe(1);
    expect(dayIndex('2026-03-29') - dayIndex('2026-03-28')).toBe(1);
  });
  test('round trip', () => {
    for (const iso of ['1970-01-01', '2000-02-29', '2026-12-03', '2031-07-09']) {
      expect(fromDayIndex(dayIndex(iso))).toBe(iso);
    }
  });
});

describe('toPoints', () => {
  test('empty input gives empty output', () => {
    expect(toPoints([])).toEqual([]);
  });
  test('maps date and value, adds day', () => {
    expect(toPoints([{ date: '1970-01-03', value: 80.5 }])).toEqual([{ date: '1970-01-03', day: 2, value: 80.5 }]);
  });
  test('keeps order', () => {
    const p = toPoints([
      { date: '2026-12-01', value: 1 },
      { date: '2026-12-02', value: 2 },
    ]);
    expect(p.map((x) => x.value)).toEqual([1, 2]);
    expect(p[1].day - p[0].day).toBe(1);
  });
});

describe('toPoints bad input', () => {
  test('skips malformed dates and non-finite values', () => {
    expect(
      toPoints([
        { date: '2025-ab-01', value: 1 },
        { date: '2026-01-01', value: NaN },
        { date: '2026-01-02', value: Infinity },
        { date: '2026-1-3', value: 1 },
      ]),
    ).toEqual([]);
  });
  test('keeps the good entries around the bad ones', () => {
    const p = toPoints([
      { date: '2026-01-01', value: 1 },
      { date: 'garbage', value: 2 },
      { date: '2026-01-03', value: 3 },
    ]);
    expect(p.map((x) => x.value)).toEqual([1, 3]);
  });
});
