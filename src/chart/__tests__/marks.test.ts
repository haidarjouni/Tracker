import { describe, expect, test } from '@jest/globals';
import { dayIndex, fromDayIndex } from '../days';
import { buildMarks } from '../marks';
import { trendSeries } from '../series';
import type { Point } from '../types';

const pt = (day: number, value: number): Point => ({ date: fromDayIndex(day), day, value });

describe('buildMarks: line mode', () => {
  const dots = [pt(100, 80), pt(101, 82), pt(103, 81)];
  const trend = trendSeries(dots);

  test('Selection.line is the trend on that day, y sits on the trend, x is the day', () => {
    const marks = buildMarks('line', '1W', dots, trend, null, 40);
    expect(marks).toHaveLength(3);
    marks.forEach((m, i) => {
      const t = trend.find((p) => p.day === dots[i].day)!;
      expect(m.line).toBe(t.value);
      expect(m.y).toBe(t.value);
      expect(m.x).toBe(dots[i].day);
      expect(m.value).toBe(dots[i].value);
      expect(m.span).toBe(1);
    });
  });
  test('downsamples dots when the width is known, not when it is 0', () => {
    const many = Array.from({ length: 100 }, (_, i) => pt(i, 80 + (i % 3)));
    const t = trendSeries(many);
    expect(buildMarks('line', 'All', many, t, null, 0)).toHaveLength(100);
    expect(buildMarks('line', 'All', many, t, null, 0.5).length).toBeLessThan(30);
  });
  test('a dot with no trend point has line null and sits on its value', () => {
    const [m] = buildMarks('line', '1W', [pt(5, 80)], [], null, 40);
    expect(m).toMatchObject({ line: null, y: 80 });
  });
});

describe('buildMarks: points mode', () => {
  test('no line value, y is the entry', () => {
    const p = [pt(1, 86), pt(8, 85.5)];
    const marks = buildMarks('points', '3M', p, p, null, 3);
    expect(marks.map((m) => [m.x, m.y, m.line])).toEqual([
      [1, 86, null],
      [8, 85.5, null],
    ]);
  });
});

describe('buildMarks: bars', () => {
  // Mon 2026-11-30 .. Sun 2026-12-06 is one ISO week
  const mon = dayIndex('2026-11-30');
  const steps = [pt(mon, 5000), pt(mon + 2, 15000)];
  const avg = Array.from({ length: 10 }, (_, i) => pt(mon - 2 + i, 1000 * (i + 1)));

  test('daily bars: x is the day, y the average on that day, hit by target', () => {
    const marks = buildMarks('bars', '1M', steps, avg, 10000, 5);
    expect(marks.map((m) => [m.x, m.hit, m.span])).toEqual([
      [mon, false, 1],
      [mon + 2, true, 1],
    ]);
    expect(marks[0].y).toBe(3000);
    expect(marks[0].line).toBe(3000);
  });
  test('1Y bar: x is the centre of the week, y the average there, line the average on the last day', () => {
    const [bar] = buildMarks('bars', '1Y', steps, avg, 10000, 0.8);
    expect(bar.span).toBe(7);
    expect(bar.x).toBe(mon + 3);
    expect(bar.y).toBe(avg.find((p) => p.day === mon + 3)!.value);
    expect(bar.line).toBe(avg.find((p) => p.day === mon + 6)!.value);
    expect(bar.y).not.toBe(bar.line);
  });
  test('month bar with an even span has a half-day centre, y from the nearest average day', () => {
    const feb = dayIndex('2026-02-01');
    const a = [pt(feb + 13, 100), pt(feb + 14, 200)];
    const [bar] = buildMarks('bars', 'All', [pt(feb, 1000)], a, 10000, 0.1);
    expect(bar.span).toBe(28);
    expect(bar.x).toBe(feb + 13.5);
    expect(bar.y).toBe(100);
  });
  test('no average inside the bar: y sits on the bar, line is null', () => {
    const far = [pt(mon + 100, 7000)];
    const [bar] = buildMarks('bars', '1Y', steps, far, 10000, 0.8);
    expect(bar.y).toBe(bar.value);
    expect(bar.line).toBeNull();
  });
  test('empty', () => {
    expect(buildMarks('bars', '1M', [], [], 10000, 5)).toEqual([]);
  });
});
