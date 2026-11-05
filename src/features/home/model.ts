import {
  dateObject,
  displayMeasurement,
  shiftDate,
} from '@/features/body/model';
import {
  measurementUnits,
  type BodyRecord,
  type UnitSystem,
} from '@/features/body/types';

import type {
  ChartWindow,
  HomeRange,
  MeasurementPoint,
  Metric,
  WeeklyAverage,
} from './types';

function storedMeasurement(record: BodyRecord, metric: Metric) {
  if (metric === 'steps') return record.steps;
  return metric === 'weight' ? record.weightKg : record.waistCm;
}

function convertedValue(value: number, unit: UnitSystem, metric: Metric) {
  return unit === 'metric' || metric === 'steps'
    ? value
    : value / (metric === 'weight' ? 0.45359237 : 2.54);
}

export function metricUnit(metric: Metric, unit: UnitSystem): string {
  return metric === 'steps' ? 'steps' : measurementUnits[unit][metric];
}

export function formatValue(value: number): string {
  return String(Number(value.toFixed(2)));
}

export function fullDate(date: string): string {
  return dateObject(date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function shortDate(date: string): string {
  return dateObject(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/** Calendar distance, independent of daylight-saving changes. */
export function calendarDays(from: string, to: string): number {
  function serial(date: string) {
    const [year, month, day] = date.split('-').map(Number);
    const utc = new Date(0);
    utc.setUTCFullYear(year, month - 1, day);
    utc.setUTCHours(0, 0, 0, 0);
    return utc.getTime() / 86_400_000;
  }
  return serial(to) - serial(from);
}

export function earliestMeasurementDate(
  records: BodyRecord[],
  today: string,
): string | null {
  return records.reduce<string | null>((earliest, record) => {
    if (
      record.date > today ||
      (record.weightKg === null &&
        record.waistCm === null &&
        record.steps === null)
    )
      return earliest;
    return earliest === null || record.date < earliest ? record.date : earliest;
  }, null);
}

/** Offset counts complete windows back from today, rather than calendar months. */
export function chartWindow(
  today: string,
  range: HomeRange,
  offset = 0,
  earliest: string | null = null,
): ChartWindow {
  if (range === 'all') {
    return {
      start: earliest ?? today,
      end: today,
      canPrevious: false,
      canNext: false,
    };
  }
  const end = shiftDate(today, -Math.max(0, offset) * range);
  const start = shiftDate(end, -(range - 1));
  return {
    start,
    end,
    canPrevious: earliest !== null && earliest < start,
    canNext: offset > 0,
  };
}

export function measurementPoints(
  records: BodyRecord[],
  metric: Metric,
  unit: UnitSystem,
  window: Pick<ChartWindow, 'start' | 'end'>,
): MeasurementPoint[] {
  return records
    .filter(
      (record) =>
        record.date >= window.start &&
        record.date <= window.end &&
        storedMeasurement(record, metric) !== null,
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((record) => {
      const storedValue = storedMeasurement(record, metric)!;
      return {
        date: record.date,
        value: convertedValue(storedValue, unit, metric),
        storedValue,
        day: calendarDays(window.start, record.date),
      };
    });
}

export function periodChange(points: MeasurementPoint[]): number | null {
  return points.length < 2
    ? null
    : points[points.length - 1].value - points[0].value;
}

export function yAxisBounds(points: MeasurementPoint[], wholeNumbers = false) {
  if (!points.length) return { min: 0, max: 1, step: 0.25 };
  let low = points[0].value;
  let high = low;
  for (const point of points) {
    low = Math.min(low, point.value);
    high = Math.max(high, point.value);
  }
  const padding = Math.max((high - low) * 0.15, Math.abs(low) * 0.005, 0.1);
  if (wholeNumbers) {
    const min = Math.max(0, Math.floor(low - padding));
    const step = Math.max(1, Math.ceil((high + padding - min) / 4));
    return { min, max: min + step * 4, step };
  }
  const roughStep = (high - low + padding * 2) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const step =
    (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) *
    magnitude;
  const min = Math.max(0, Math.floor((low - padding) / step) * step);
  const max = Math.ceil((high + padding) / step) * step;
  return { min, max, step };
}

export function weeklyAverage(
  records: BodyRecord[],
  metric: Metric,
  unit: UnitSystem,
  today: string,
): WeeklyAverage {
  const monday = shiftDate(today, -((dateObject(today).getDay() + 6) % 7));
  const points = measurementPoints(records, metric, unit, {
    start: monday,
    end: today,
  });
  const count = points.length;
  // Average stored values before conversion or display rounding.
  const mean = count
    ? points.reduce((sum, point) => sum + point.storedValue / count, 0)
    : null;
  const value = mean === null ? null : convertedValue(mean, unit, metric);
  const formatted =
    metric === 'steps'
      ? mean === null
        ? ''
        : formatValue(mean)
      : displayMeasurement(mean, unit, metric);
  const suffix = metricUnit(metric, unit);
  const terms = points.map((point) => formatValue(point.value));
  const rounded =
    value !== null &&
    (Math.abs(Number(formatted) - value) > 1e-9 ||
      points.some(
        (point, i) => Math.abs(Number(terms[i]) - point.value) > 1e-9,
      ));
  const calculation = count
    ? `(${terms.join(' + ')}) ÷ ${count} ${rounded ? '≈' : '='} ${formatted} ${suffix}.`
    : 'No entries this week.';
  const explanation = [
    `Uses your logged ${metric} measurements from Monday, ${fullDate(monday)} through today, ${fullDate(today)}.`,
    calculation,
    'Calculated with full stored precision; displayed values are rounded to at most two decimal places.',
    'Missing days and measurements from previous weeks are excluded. Changing the chart range does not change this average.',
  ].join(' ');
  return {
    start: monday,
    end: today,
    count,
    value,
    formatted,
    calculation,
    explanation,
  };
}
