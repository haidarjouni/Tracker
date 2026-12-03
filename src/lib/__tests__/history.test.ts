import { describe, expect, test } from '@jest/globals';
import type { Measurement, MetricType } from '@/db/measurements';
import { addDays } from '../dates';
import { buildHistory, filterAnnouncement, rowA11yLabel, type HistoryItem } from '../history';

const LOCALE = 'en-GB';
const TODAY = '2026-12-01';

const m = (id: number, type: MetricType, date: string, value: number): Measurement => ({
  id,
  type,
  date,
  value,
  created_at: '',
});

const none: Record<MetricType, Measurement[]> = { weight: [], waist: [], steps: [] };

const rowsOf = (items: HistoryItem[]) =>
  items.flatMap((it) => (it.kind === 'row' ? [`${it.entry.type}:${it.entry.date}`] : []));

describe('buildHistory ordering', () => {
  const entries = {
    weight: [m(1, 'weight', '2026-11-29', 80), m(2, 'weight', '2026-11-30', 81)],
    waist: [m(3, 'waist', '2026-11-30', 91)],
    steps: [m(4, 'steps', '2026-11-30', 6000), m(5, 'steps', '2026-12-01', 7000)],
  };

  test('newest date first across types', () => {
    const { items } = buildHistory(entries, 'all', 10000, LOCALE);
    expect(rowsOf(items)).toEqual([
      'steps:2026-12-01',
      'weight:2026-11-30',
      'waist:2026-11-30',
      'steps:2026-11-30',
      'weight:2026-11-29',
    ]);
  });

  test('within one day the order is weight, waist, steps', () => {
    const { items } = buildHistory(
      { weight: [m(1, 'weight', TODAY, 80)], waist: [m(2, 'waist', TODAY, 90)], steps: [m(3, 'steps', TODAY, 5000)] },
      'all',
      10000,
      LOCALE,
    );
    expect(rowsOf(items)).toEqual(['weight:2026-12-01', 'waist:2026-12-01', 'steps:2026-12-01']);
  });

  test('does not mutate the inputs', () => {
    const before = JSON.stringify(entries);
    buildHistory(entries, 'all', 10000, LOCALE);
    expect(JSON.stringify(entries)).toBe(before);
  });
});

describe('buildHistory month headers', () => {
  const entries = {
    weight: [m(1, 'weight', '2026-11-29', 80), m(2, 'weight', '2026-12-01', 81)],
    waist: [m(3, 'waist', '2026-11-30', 91)],
    steps: [],
  };

  test('one header before each month, labelled, with sticky indices', () => {
    const { items, stickyIndices, rowCount } = buildHistory(entries, 'all', 10000, LOCALE);
    expect(items.map((it) => (it.kind === 'month' ? it.label : it.entry.id))).toEqual([
      'December 2026',
      2,
      'November 2026',
      3,
      1,
    ]);
    expect(stickyIndices).toEqual([0, 2]);
    expect(rowCount).toBe(3);
  });

  test('header keys use the month, rows use the entry id', () => {
    const { items } = buildHistory(entries, 'all', 10000, LOCALE);
    expect(items[0]).toEqual({ kind: 'month', key: 'm:2026-12', label: 'December 2026' });
    expect(items[1].key).toBe('r:2');
  });

  test('year boundary starts a new header', () => {
    const { items, stickyIndices } = buildHistory(
      { weight: [m(1, 'weight', '2025-12-31', 80), m(2, 'weight', '2026-01-02', 81)], waist: [], steps: [] },
      'all',
      10000,
      LOCALE,
    );
    expect(items.filter((it) => it.kind === 'month').map((it) => it.key)).toEqual(['m:2026-01', 'm:2025-12']);
    expect(stickyIndices).toEqual([0, 2]);
  });

  test('keys are unique', () => {
    const { items } = buildHistory(entries, 'all', 10000, LOCALE);
    expect(new Set(items.map((it) => it.key)).size).toBe(items.length);
  });
});

describe('buildHistory filter', () => {
  const entries = {
    weight: [m(1, 'weight', '2026-11-29', 80)],
    waist: [m(3, 'waist', '2026-11-20', 92), m(2, 'waist', '2026-11-29', 91)],
    steps: [m(4, 'steps', '2026-11-29', 6000)],
  };

  test.each([
    ['weight', ['weight:2026-11-29']],
    ['waist', ['waist:2026-11-29', 'waist:2026-11-20']],
    ['steps', ['steps:2026-11-29']],
  ] as const)('%s shows only that type, newest first', (filter, expected) => {
    const { items, rowCount } = buildHistory(entries, filter, 10000, LOCALE);
    expect(rowsOf(items)).toEqual(expected);
    expect(rowCount).toBe(expected.length);
  });

  test('empty input gives no items and no sticky indices', () => {
    expect(buildHistory(none, 'all', 10000, LOCALE)).toEqual({ items: [], stickyIndices: [], rowCount: 0 });
  });
});

describe('buildHistory goalHit', () => {
  test('steps at exactly the target count as hit, one below does not', () => {
    const { items } = buildHistory(
      { weight: [], waist: [], steps: [m(2, 'steps', '2026-11-28', 9999), m(1, 'steps', '2026-11-29', 10000)] },
      'steps',
      10000,
      LOCALE,
    );
    const hits = items.flatMap((it) => (it.kind === 'row' ? [it.goalHit] : []));
    expect(hits).toEqual([true, false]);
  });

  test('other metrics are never a goal hit', () => {
    const { items } = buildHistory(
      { weight: [m(1, 'weight', TODAY, 999)], waist: [m(2, 'waist', TODAY, 200)], steps: [] },
      'all',
      10,
      LOCALE,
    );
    expect(items.flatMap((it) => (it.kind === 'row' ? [it.goalHit] : []))).toEqual([false, false]);
  });
});

describe('buildHistory scale', () => {
  test('about 11,000 rows build fast', () => {
    const days = 3667;
    const make = (type: MetricType, offset: number) =>
      Array.from({ length: days }, (_, i) => m(i * 3 + offset, type, addDays('2016-01-01', i), 5000 + i));
    const entries = { weight: make('weight', 1), waist: make('waist', 2), steps: make('steps', 3) };

    const start = Date.now();
    const { items, rowCount, stickyIndices } = buildHistory(entries, 'all', 10000, LOCALE);
    const elapsed = Date.now() - start;

    expect(rowCount).toBe(days * 3);
    expect(items.length).toBe(rowCount + stickyIndices.length);
    expect(elapsed).toBeLessThan(1000);
  });
});

describe('filterAnnouncement', () => {
  test('all entries, plural', () => {
    expect(filterAnnouncement('all', 412)).toBe('Showing all entries, 412 entries');
  });

  test('a type, plural', () => {
    expect(filterAnnouncement('waist', 14)).toBe('Showing waist entries, 14 entries');
  });

  test('singular for one', () => {
    expect(filterAnnouncement('steps', 1)).toBe('Showing steps entries, 1 entry');
    expect(filterAnnouncement('all', 1)).toBe('Showing all entries, 1 entry');
  });

  test('thousands separator', () => {
    expect(filterAnnouncement('all', 11000)).toBe('Showing all entries, 11,000 entries');
  });
});

describe('rowA11yLabel', () => {
  test('weight in kilograms with spoken day', () => {
    expect(rowA11yLabel(m(1, 'weight', '2026-11-29', 82.4), false, 'metric', TODAY, LOCALE)).toBe(
      'Weight, 82.4 kilograms, Sunday 29 November.',
    );
  });

  test('waist in inches when imperial', () => {
    expect(rowA11yLabel(m(1, 'waist', '2026-11-29', 91.44), false, 'imperial', TODAY, LOCALE)).toBe(
      'Waist, 36.0 inches, Sunday 29 November.',
    );
  });

  test('steps goal hit, no unit word, today and yesterday words', () => {
    expect(rowA11yLabel(m(1, 'steps', '2026-11-30', 12480), true, 'metric', TODAY, LOCALE)).toBe(
      'Steps, 12,480, goal hit, Yesterday.',
    );
    expect(rowA11yLabel(m(2, 'steps', TODAY, 500), false, 'metric', TODAY, LOCALE)).toBe('Steps, 500, Today.');
  });

  test('steps goal hit with a full date', () => {
    expect(rowA11yLabel(m(1, 'steps', '2026-11-29', 12480), true, 'metric', TODAY, LOCALE)).toBe(
      'Steps, 12,480, goal hit, Sunday 29 November.',
    );
  });
});
