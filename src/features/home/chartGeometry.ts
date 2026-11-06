import { calendarDays, formatValue } from './model';
import type { ChartWindow, MeasurementPoint } from './types';

const EDGE = 6;

export function axisValue(value: number): string {
  return Math.abs(value) >= 10_000
    ? value.toExponential(1).replace('.0e', 'e').replace('e+', 'e')
    : formatValue(value);
}

/** Keep empty calendar time at both ends; never add synthetic measurements. */
export function chartGeometry(
  points: MeasurementPoint[],
  window: ChartWindow,
  width: number,
) {
  const days = Math.max(1, calendarDays(window.start, window.end));
  const perDay = Math.max(1, width - EDGE * 2) / days;
  const x = points.map((point) => EDGE + point.day * perDay);
  const first = x[0] ?? EDGE;
  const last = x[x.length - 1] ?? first;
  return {
    x,
    initialSpacing: first,
    endSpacing: Math.max(EDGE, width - last),
    // Gifted Charts uses global spacing to close area fills at the last point.
    spacing: points.length > 1 ? (last - first) / (points.length - 1) : 0,
    gaps: x.map((position, index) => (x[index + 1] ?? position) - position),
  };
}

export function nearestPoint(positions: number[], location: number): number {
  let nearest = 0;
  for (let index = 1; index < positions.length; index++) {
    if (
      Math.abs(positions[index] - location) <
      Math.abs(positions[nearest] - location)
    )
      nearest = index;
  }
  return nearest;
}
