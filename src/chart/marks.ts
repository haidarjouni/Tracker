import { barBuckets, downsampleDots } from './series';
import { nearestIndex } from './scrub';
import type { ChartMode, Point, Range, Selection } from './types';

// x: centre in day units (a bar's middle), y: the value the marker dot sits on.
export type Mark = Selection & { x: number; y: number };

// The marks scrub and TalkBack step through: dots (line), points, or bars.
// `lineAll` is the trend / 7-day average (line, bars) or the points themselves; `visible` the values inside the window.
// pxPerDay 0 (width not measured yet) skips the dot downsampling.
export function buildMarks(
  mode: ChartMode,
  range: Range,
  visible: Point[],
  lineAll: Point[],
  goal: number | null,
  pxPerDay: number,
): Mark[] {
  const lineAt = new Map(lineAll.map((p) => [p.day, p.value]));

  if (mode === 'bars') {
    const lineDays = lineAll.map((p) => p.day);
    return barBuckets(visible, range, goal ?? Infinity).map((b) => {
      const last = b.day + b.span - 1;
      const centre = b.day + (b.span - 1) / 2;
      // The dot sits on the average line at the bar's centre; with no average inside the bar it sits on the bar.
      const near = lineAll[nearestIndex(lineDays, centre)];
      const y = near && near.day >= b.day && near.day <= last ? near.value : b.value;
      return { date: b.date, span: b.span, value: b.value, line: lineAt.get(last) ?? null, hit: b.hit, x: centre, y };
    });
  }

  const dots = mode === 'line' && pxPerDay > 0 ? downsampleDots(visible, lineAll, pxPerDay) : visible;
  return dots.map((p) => {
    const trend = mode === 'line' ? (lineAt.get(p.day) ?? null) : null;
    return { date: p.date, span: 1, value: p.value, line: trend, x: p.day, y: trend ?? p.value };
  });
}
