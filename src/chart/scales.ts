import { scaleLinear } from 'd3-scale';
import { addDays } from '@/lib/dates';
import { dayIndex, isIsoDate } from './days';
import type { ChartMode, DayWindow, Matrix, Range, YScale } from './types';

const RANGE_DAYS = { '1W': 7, '1M': 30, '3M': 91, '1Y': 365 } as const;

// Every window ends today. `All` runs from the first entry, at least 7 days.
export function rangeWindow(range: Range, today: string, firstDate: string | null): DayWindow {
  const sevenDays = addDays(today, -6);
  if (range !== 'All') return { start: addDays(today, 1 - RANGE_DAYS[range]), end: today };
  return { start: firstDate && isIsoDate(firstDate) && firstDate < sevenDays ? firstDate : sevenDays, end: today };
}

const FALLBACK: YScale = { min: 0, max: 1, ticks: [0, 0.5, 1], goal: null };

// Pad, nice-round and pick exactly 3 gridline ticks (d3's ticks(3) gives 4-5 after nice).
function fit(lo: number, hi: number, padBottom: boolean, goal: YScale['goal']): YScale {
  const pad = (hi - lo) * 0.1;
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || !Number.isFinite(pad)) return FALLBACK;
  const scale = scaleLinear()
    .domain([padBottom ? lo - pad : lo, hi + pad])
    .nice(3);
  let k = 3;
  let ticks = scale.ticks(k);
  while (ticks.length < 3 && k < 50) ticks = scale.ticks(++k);
  if (ticks.length < 3) return FALLBACK;
  const [min, max] = scale.domain();
  const skip = Math.floor((ticks.length - 3) / 2);
  return { min, max, ticks: ticks.slice(skip, skip + 3), goal };
}

// The goal joins the domain only within one data span of the nearest data edge; otherwise it is pinned.
function goalMode(goal: number | null, lo: number, hi: number): YScale['goal'] {
  if (goal === null) return null;
  const span = hi - lo;
  return goal < lo - span ? 'pinnedBottom' : goal > hi + span ? 'pinnedTop' : 'line';
}

// Non-finite values are ignored (a non-finite goal counts as none), so d3 never sees them.
const finite = (n: number | null): n is number => n !== null && Number.isFinite(n);

// Loops, not Math.min(...values): a long series would overflow the argument limit.
function extent(values: number[], fallback: number): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return lo > hi ? [fallback, fallback] : [lo, hi];
}

export function yScale(values: number[], goalIn: number | null): YScale {
  const goal = finite(goalIn) ? goalIn : null;
  let [lo, hi] = extent(values, goal ?? 0);
  // Not `===`: equal dots and a float trend can differ by a few ulps.
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const mode = goalMode(goal, lo, hi);
  if (mode === 'line') {
    lo = Math.min(lo, goal!);
    hi = Math.max(hi, goal!);
  }
  return fit(lo, hi, true, mode);
}

// Bars grow from zero: the domain starts at 0 and only the top is padded.
export function barsYScale(values: number[], goalIn: number | null): YScale {
  const goal = finite(goalIn) ? goalIn : null;
  const [, top] = extent(values, 0);
  const hasValues = values.some(Number.isFinite);
  let hi = hasValues ? Math.max(top, 0) : (goal ?? 0);
  const mode = hasValues ? goalMode(goal, 0, hi) : goal === null ? null : 'line';
  if (mode === 'line') hi = Math.max(hi, goal!);
  return fit(0, hi || 1, false, mode);
}

// The y scale a chart mode uses. `hasData` false (empty, or nothing in the window) leaves only the goal.
export function chartYScale(
  mode: ChartMode,
  values: number[],
  lineValues: number[],
  goal: number | null,
  hasData: boolean,
): YScale {
  if (mode === 'bars') return barsYScale(hasData ? [...values, ...lineValues] : [], goal);
  if (!hasData) return yScale([], goal);
  return yScale(mode === 'line' ? [...values, ...lineValues] : values, goal);
}

// Data space (x = day index, y = value) to plot pixels. The x domain is [start - 0.5, end + 0.5],
// mapped to [inset, width - inset] so the first and last marks are not clipped at the plot edges.
export function toMatrix(
  window: DayWindow,
  y: YScale,
  plot: { width: number; height: number; inset?: number },
): Matrix {
  const inset = plot.inset ?? 0;
  const x0 = dayIndex(window.start) - 0.5;
  const sx = (plot.width - 2 * inset) / (dayIndex(window.end) + 0.5 - x0);
  const sy = -plot.height / (y.max - y.min);
  return { sx, sy, tx: inset - x0 * sx, ty: plot.height - sy * y.min };
}

// Same UTC Intl approach as formatParts in lib/dates.
function label(day: number, locale: string | undefined, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
    .format(new Date(day * 86_400_000 + 43_200_000))
    .replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Days that fall on the 1st of a month (or of a January when `januaryOnly`), ascending.
function firsts(start: number, end: number, januaryOnly: boolean): number[] {
  const out: number[] = [];
  if (!Number.isFinite(start) || !Number.isFinite(end)) return out;
  const from = new Date(start * 86_400_000);
  const step = januaryOnly ? 12 : 1;
  for (let m = januaryOnly ? 0 : from.getUTCMonth(), y = from.getUTCFullYear(); ; m += step) {
    const day = Date.UTC(y, m, 1) / 86_400_000;
    if (day > end) return out;
    if (day >= start) out.push(day);
  }
}

// Every `step`-th item counted back from the last, so the latest period always gets a label.
function fromEnd<T>(items: T[], step: number): T[] {
  return items.filter((_, i) => (items.length - 1 - i) % step === 0);
}

const MAX_LABELS = 6;

// Formats per DESIGN.md §6.1.
export function xTicks(range: Range, start: string, end: string, locale?: string): { day: number; label: string }[] {
  const s = dayIndex(start);
  const e = dayIndex(end);
  if (!Number.isFinite(s) || !Number.isFinite(e)) return [];
  const make = (days: number[], options: Intl.DateTimeFormatOptions) =>
    days.map((day) => ({ day, label: label(day, locale, options) }));
  const back = (step: number) => {
    const days: number[] = [];
    for (let d = e; d >= s; d -= step) days.unshift(d);
    return days;
  };

  if (range === '1W') return make(back(2), { weekday: 'short' });
  if (range === '1M') return make(back(7), { day: 'numeric', month: 'short' });
  if (range === '3M') return make(firsts(s, e, false), { month: 'short' });
  if (range === '1Y') return make(fromEnd(firsts(s, e, false), 2), { month: 'short' });

  if (e - s + 1 >= 730) {
    const jans = firsts(s, e, true);
    return make(fromEnd(jans, Math.ceil(jans.length / MAX_LABELS)), { year: 'numeric' });
  }
  const months = firsts(s, e, false);
  if (months.length >= 3) {
    return make(fromEnd(months, Math.ceil(months.length / MAX_LABELS)), { month: 'short', year: '2-digit' });
  }
  // Too short for month starts: 5 evenly spaced days.
  return make(
    [0, 1, 2, 3, 4].map((i) => s + Math.round(((e - s) * i) / 4)),
    { day: 'numeric', month: 'short' },
  );
}

