import type { BodyRecord } from '@/features/body/types';
import {
  calendarDays,
  chartWindow,
  earliestMeasurementDate,
  formatValue,
  fullDate,
  measurementPoints,
  periodChange,
  weeklyAverage,
  yAxisBounds,
} from '@/features/home/model';

const record = (
  date: string,
  weightKg: number | null,
  waistCm: number | null = null,
): BodyRecord => ({ date, weightKg, waistCm, steps: null });

const today = '2026-11-05';
const records = [
  record('2026-11-01', 100, 100),
  record('2026-11-02', 80, 90),
  record('2026-11-03', 79.8),
  record('2026-11-04', null, 89.4),
  record('2026-11-05', 79.6),
];

describe('steps dashboard', () => {
  const rows: BodyRecord[] = [
    { ...record('2026-10-01', null), steps: 4000 },
    { ...record('2026-11-01', null), steps: 9000 },
    { ...record('2026-11-02', null), steps: 0 },
    record('2026-11-03', 80),
    { ...record('2026-11-04', null), steps: 1000 },
    { ...record(today, null), steps: 2000 },
  ];

  it('includes zero and steps-only history with proportional gaps in either unit system', () => {
    const window = chartWindow(today, 7);
    const points = measurementPoints(rows, 'steps', 'metric', window);
    expect(points.map(({ value }) => value)).toEqual([9000, 0, 1000, 2000]);
    expect(points.map(({ day }) => day)).toEqual([2, 3, 5, 6]);
    expect(measurementPoints(rows, 'steps', 'imperial', window)).toEqual(
      points,
    );
    expect(periodChange(points)).toBe(-7000);
    expect(earliestMeasurementDate(rows, today)).toBe('2026-10-01');
    expect(
      chartWindow(today, 'all', 0, earliestMeasurementDate(rows, today)).start,
    ).toBe('2026-10-01');
  });

  it('averages only logged step days, including zero, independently of chart history', () => {
    const average = weeklyAverage(rows, 'steps', 'metric', today);
    expect(average).toMatchObject({
      count: 3,
      value: 1000,
      formatted: '1000',
      calculation: '(0 + 1000 + 2000) ÷ 3 = 1000 steps.',
    });
    expect(weeklyAverage(rows, 'steps', 'imperial', today)).toEqual(average);
    expect(weeklyAverage(rows, 'weight', 'metric', today)).toMatchObject({
      count: 1,
      value: 80,
    });
    expect(weeklyAverage(rows, 'steps', 'metric', '2026-11-09')).toMatchObject({
      count: 0,
      value: null,
    });
    const zero = measurementPoints(
      [rows[2]],
      'steps',
      'metric',
      chartWindow(today, 7),
    );
    expect(periodChange(zero)).toBeNull();
    expect(yAxisBounds(zero, true)).toEqual({ min: 0, max: 4, step: 1 });
    expect(weeklyAverage([rows[2]], 'steps', 'metric', today)).toMatchObject({
      count: 1,
      value: 0,
      formatted: '0',
    });
  });
});

describe('Monday-through-today averages', () => {
  it('excludes the previous Sunday and missing metrics independently', () => {
    const weight = weeklyAverage(records, 'weight', 'metric', today);
    const waist = weeklyAverage(records, 'waist', 'metric', today);
    expect(weight).toMatchObject({
      start: '2026-11-02',
      end: today,
      count: 3,
      formatted: '79.8',
      calculation: '(80 + 79.8 + 79.6) ÷ 3 = 79.8 kg.',
    });
    expect(weight.value).toBeCloseTo(79.8);
    expect(waist).toMatchObject({ count: 2, formatted: '89.7' });
    expect(weight.explanation).toContain('Missing days');
    expect(weight.explanation).toContain(
      'Changing the chart range does not change',
    );
    expect(weight.explanation).toContain('Mon, Nov 2, 2026');
  });

  it('includes the current Sunday before resetting on Monday', () => {
    const rows = [
      record('2026-11-02', 80),
      record('2026-11-08', 78),
      record('2026-11-09', 76),
    ];
    expect(weeklyAverage(rows, 'weight', 'metric', '2026-11-08')).toMatchObject(
      {
        start: '2026-11-02',
        count: 2,
        formatted: '79',
      },
    );
    expect(weeklyAverage(rows, 'weight', 'metric', '2026-11-09')).toMatchObject(
      {
        start: '2026-11-09',
        count: 1,
        formatted: '76',
      },
    );
  });

  it.each([
    ['2027-01-01', '2026-12-28'],
    ['2026-03-01', '2026-02-23'],
    ['2024-03-01', '2024-02-26'],
  ])('handles the week spanning %s', (date, monday) => {
    const result = weeklyAverage(
      [record(monday, 80), record(date, 82)],
      'weight',
      'metric',
      date,
    );
    expect(result).toMatchObject({ start: monday, count: 2, formatted: '81' });
  });

  it('averages stored precision before rounding or unit conversion', () => {
    const result = weeklyAverage(
      [record('2026-11-02', 1.004), record('2026-11-03', 1.014)],
      'weight',
      'metric',
      today,
    );
    expect(result.formatted).toBe('1.01');
    expect(result.calculation).toContain('≈');
    const imperial = weeklyAverage(
      [record('2026-11-02', 100 * 0.45359237), record(today, 102 * 0.45359237)],
      'weight',
      'imperial',
      today,
    );
    expect(imperial.formatted).toBe('101');
    expect(imperial.calculation).toBe('(100 + 102) ÷ 2 = 101 lb.');
  });

  it('reports no entries without substituting zero for missing days', () => {
    expect(
      weeklyAverage(records, 'waist', 'metric', '2026-11-09'),
    ).toMatchObject({
      count: 0,
      value: null,
      formatted: '',
      calculation: 'No entries this week.',
    });
  });

  it('remains identical while chart windows and point selections vary', () => {
    const before = weeklyAverage(records, 'weight', 'metric', today);
    for (const offset of [0, 1, 8]) {
      const points = measurementPoints(
        records,
        'weight',
        'metric',
        chartWindow(today, 30, offset),
      );
      points.reverse();
      expect(weeklyAverage(records, 'weight', 'metric', today)).toEqual(before);
    }
  });
});

describe('shared chart windows', () => {
  it('defaults to the last 30 calendar days including today', () => {
    expect(chartWindow(today, 30)).toEqual({
      start: '2026-10-07',
      end: today,
      canPrevious: false,
      canNext: false,
    });
  });

  it.each([7, 30, 90] as const)('shifts by exactly %i days', (range) => {
    const latest = chartWindow(today, range, 0, '2020-01-01');
    const previous = chartWindow(today, range, 1, '2020-01-01');
    expect(calendarDays(previous.end, latest.end)).toBe(range);
    expect(calendarDays(previous.start, latest.start)).toBe(range);
    expect(calendarDays(previous.start, previous.end)).toBe(range - 1);
    expect(previous.canNext).toBe(true);
    expect(latest.canNext).toBe(false);
  });

  it('stops backward navigation once the earliest metric is included', () => {
    const earliest = '2026-10-01';
    expect(chartWindow(today, 30, 0, earliest).canPrevious).toBe(true);
    expect(chartWindow(today, 30, 1, earliest).canPrevious).toBe(false);
    expect(chartWindow(today, 30, 0, '2026-10-07').canPrevious).toBe(false);
  });

  it('ignores empty and future records when finding measurement history', () => {
    expect(
      earliestMeasurementDate(
        [record('2020-01-01', null), record('2030-01-01', 80), ...records],
        today,
      ),
    ).toBe('2026-11-01');
    expect(earliestMeasurementDate([record(today, null)], today)).toBeNull();
  });

  it('fits all history and disables arrows, including empty history', () => {
    expect(chartWindow(today, 'all', 8, '2020-01-01')).toEqual({
      start: '2020-01-01',
      end: today,
      canPrevious: false,
      canNext: false,
    });
    expect(chartWindow(today, 'all').start).toBe(today);
  });
});

describe('actual measurement series', () => {
  it('orders entries, preserves skipped days and does not mutate records', () => {
    const rows = [
      record('2026-11-06', 79),
      record('2026-11-03', 80),
      record('2026-11-02', 81),
    ];
    const points = measurementPoints(rows, 'weight', 'metric', {
      start: '2026-11-02',
      end: '2026-11-06',
    });
    expect(points.map(({ day }) => day)).toEqual([0, 1, 4]);
    expect(points.map(({ value }) => value)).toEqual([81, 80, 79]);
    expect(rows[0].date).toBe('2026-11-06');
    expect(periodChange(points)).toBe(-2);
  });

  it('converts kg/lb and cm/in without rounding chart coordinates', () => {
    const rows = [record(today, 80, 90)];
    const window = { start: today, end: today };
    expect(
      measurementPoints(rows, 'weight', 'imperial', window)[0].value,
    ).toBeCloseTo(176.3698097479);
    expect(
      measurementPoints(rows, 'waist', 'imperial', window)[0].value,
    ).toBeCloseTo(35.4330708661);
  });

  it('filters each metric and period independently', () => {
    expect(
      measurementPoints(records, 'waist', 'metric', {
        start: '2026-11-03',
        end: '2026-11-05',
      }).map(({ date }) => date),
    ).toEqual(['2026-11-04']);
    expect(
      measurementPoints(records, 'weight', 'metric', {
        start: '2020-01-01',
        end: '2020-01-30',
      }),
    ).toEqual([]);
  });

  it('handles empty, single, constant, and nearly constant datasets', () => {
    expect(periodChange([])).toBeNull();
    expect(yAxisBounds([])).toEqual({ min: 0, max: 1, step: 0.25 });
    for (const rows of [
      [record(today, 80)],
      [record('2026-11-02', 80), record(today, 80)],
      [record('2026-11-02', 80), record(today, 80.001)],
    ]) {
      const points = measurementPoints(
        rows,
        'weight',
        'metric',
        chartWindow(today, 7),
      );
      const bounds = yAxisBounds(points);
      expect(bounds.min).toBeLessThan(80);
      expect(bounds.max).toBeGreaterThan(80.001);
      expect(bounds.step).toBeGreaterThan(0);
      if (rows.length === 1) expect(periodChange(points)).toBeNull();
    }
  });

  it('uses elapsed calendar days across DST and year boundaries', () => {
    expect(calendarDays('2026-03-07', '2026-03-10')).toBe(3);
    expect(calendarDays('2026-12-31', '2027-01-02')).toBe(2);
    expect(calendarDays('2024-02-28', '2024-03-01')).toBe(2);
    expect(fullDate(today)).toBe('Thu, Nov 5, 2026');
    expect(formatValue(-0.0001)).toBe('0');
  });
});
