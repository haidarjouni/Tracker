import { line, curveMonotoneX } from 'd3-shape';
import { dayIndex, fromDayIndex } from './days';
import type { Bar, DayWindow, Point, Range } from './types';

const WINDOW_DAYS = 7;

// 7-day trailing mean over calendar days: one point per day whose window (that day + 6 before) holds an entry.
// Ends on the last entry's day, so the line never runs past the latest log.
export function trendSeries(points: Point[]): Point[] {
  const out: Point[] = [];
  if (points.length === 0) return out;
  const last = points[points.length - 1].day;
  let lo = 0;
  let hi = 0;
  for (let day = points[0].day; day <= last; day++) {
    while (hi < points.length && points[hi].day <= day) hi++;
    while (lo < hi && points[lo].day <= day - WINDOW_DAYS) lo++;
    if (hi === lo) continue;
    let sum = 0;
    for (let i = lo; i < hi; i++) sum += points[i].value;
    out.push({ date: fromDayIndex(day), day, value: sum / (hi - lo) });
  }
  return out;
}

// About 1 point per dp column; the last point always stays (the now-dot sits on it).
export function thinLine(points: Point[], pxPerDay: number): Point[] {
  const out: Point[] = [];
  let lastColumn = NaN;
  points.forEach((p, i) => {
    const column = Math.floor(p.day * pxPerDay);
    if (column !== lastColumn || i === points.length - 1) out.push(p);
    lastColumn = column;
  });
  return out;
}

// At most 1 dot per 2 dp column, the one closest to the trend.
export function downsampleDots(dots: Point[], trend: Point[], pxPerDay: number): Point[] {
  const trendAt = new Map(trend.map((t) => [t.day, t.value]));
  const distance = (d: Point) => Math.abs(d.value - (trendAt.get(d.day) ?? d.value));
  const out: Point[] = [];
  let column = NaN;
  for (const d of dots) {
    const c = Math.floor(((d.day - dots[0].day) * pxPerDay) / 2);
    if (c !== column) out.push(d);
    else if (distance(d) < distance(out[out.length - 1])) out[out.length - 1] = d;
    column = c;
  }
  return out;
}

// Days since Monday: 1970-01-01 was a Thursday.
const sinceMonday = (day: number) => (((day + 3) % 7) + 7) % 7;

// Day and span of the period a day belongs to: itself, its ISO week (1Y) or its calendar month (All).
function period(day: number, range: Range): { day: number; span: number } {
  if (range === '1Y') return { day: day - sinceMonday(day), span: 7 };
  if (range !== 'All') return { day, span: 1 };
  const d = new Date(day * 86_400_000);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const first = Date.UTC(y, m, 1) / 86_400_000;
  return { day: first, span: Date.UTC(y, m + 1, 1) / 86_400_000 - first };
}

export function barBuckets(points: Point[], range: Range, target: number): Bar[] {
  const sums: { day: number; span: number; sum: number; n: number }[] = [];
  for (const p of points) {
    const per = period(p.day, range);
    const last = sums[sums.length - 1];
    if (last && last.day === per.day) {
      last.sum += p.value;
      last.n++;
    } else sums.push({ ...per, sum: p.value, n: 1 });
  }
  return sums.map((b) => {
    const value = b.sum / b.n;
    return { date: fromDayIndex(b.day), day: b.day, span: b.span, value, hit: value >= target };
  });
}

// Monotone cubic in data space (x = day index, y = value). A new subpath starts where two
// consecutive points are `breakDays` or more apart, so the line never bridges a long gap.
export function linePath(points: Point[], breakDays = 7): string {
  const segments: Point[][] = [];
  points.forEach((p, i) => {
    if (i === 0 || p.day - points[i - 1].day >= breakDays) segments.push([p]);
    else segments[segments.length - 1].push(p);
  });
  const draw = line<Point>()
    .x((p) => p.day)
    .y((p) => p.value)
    .curve(curveMonotoneX);
  return segments.map((s) => draw(s)).join('');
}

// A line breaks where a calendar day has no point. Thinned points sit up to 1/pxPerDay days apart, so only wider gaps count.
// pxPerDay 0 (width not measured yet) counts as 1.
export function lineBreakDays(pxPerDay: number): number {
  return Math.max(2, Math.ceil(1 / (pxPerDay || 1)) + 1);
}

// The last two points of a (thinned) line, which the now-dot gap shortens; null when a break leaves the last point alone.
export function trimLine(thinned: Point[], breakDays: number): [Point, Point] | null {
  const prev = thinned.at(-2);
  const now = thinned.at(-1);
  return prev && now && now.day - prev.day < breakDays ? [prev, now] : null;
}

// Points inside either window plus one either side of each, so a path built from them runs off the window edges.
export function windowPoints(points: Point[], a: DayWindow, b: DayWindow): Point[] {
  const keep = new Array<boolean>(points.length).fill(false);
  for (const w of [a, b]) {
    const start = dayIndex(w.start);
    const end = dayIndex(w.end);
    let first = points.findIndex((p) => p.day >= start);
    if (first < 0) first = points.length;
    let last = first - 1;
    while (last + 1 < points.length && points[last + 1].day <= end) last++;
    for (let i = Math.max(0, first - 1); i <= Math.min(points.length - 1, last + 1); i++) keep[i] = true;
  }
  return points.filter((_, i) => keep[i]);
}
