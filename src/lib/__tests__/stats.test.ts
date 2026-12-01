import { describe, expect, test } from '@jest/globals';
import { weightStats, type Entry } from '../stats';

const TODAY = '2026-12-01';
const w = (date: string, value: number): Entry => ({ date, value });
const lose = { direction: 'lose', targetKg: 78 } as const;
const gain = { direction: 'gain', targetKg: 85 } as const;
const maintain = { direction: 'maintain', targetKg: 80 } as const;

// Two entries one week apart: vsLastWeek.value equals (this week - last week) = change.
const withChange = (change: number) => [w('2026-11-24', 80), w(TODAY, 80 + change)];

describe('avg7', () => {
  test('avg7 uses today and the 6 days before', () => {
    const s = weightStats([w('2026-11-24', 100), w('2026-11-25', 80), w(TODAY, 82)], TODAY, null);
    expect(s.avg7).toBe(81);
  });

  test('avg7 null when the last 7 days are empty', () => {
    const entries = [w('2026-11-20', 80)];
    const s = weightStats(entries, TODAY, lose);
    expect(s.avg7).toBeNull();
    expect(s.vsLastWeek.value).toBeNull();
    expect(s.rate4w.value).toBeNull();
    expect(s.toTarget).toEqual({ kind: 'noData' });
    expect(weightStats(entries, TODAY, null).toTarget).toEqual({ kind: 'noGoal' });
  });
});

describe('vs last week', () => {
  test('this week avg minus last week avg', () => {
    expect(weightStats([w('2026-11-24', 83), w(TODAY, 82)], TODAY, null).vsLastWeek.value).toBe(-1);
  });
  test('null without last week data', () => {
    expect(weightStats([w(TODAY, 82)], TODAY, null).vsLastWeek.value).toBeNull();
  });
});

describe('4-week rate', () => {
  const base = [w('2026-11-04', 85), w('2026-11-10', 86), w(TODAY, 82)];
  test('avg7 minus mean of the 4-week window, over 3 weeks', () => {
    expect(weightStats(base, TODAY, null).rate4w.value).toBe(-1.2);
  });
  test('entries outside the window change nothing', () => {
    const s = weightStats([...base, w('2026-11-03', 50), w('2026-11-11', 50)], TODAY, null);
    expect(s.rate4w.value).toBe(-1.2);
  });
  test('null with an empty window', () => {
    expect(weightStats([w(TODAY, 82)], TODAY, null).rate4w.value).toBeNull();
  });
});

describe('goal colouring of changes', () => {
  test('lose colouring', () => {
    expect(weightStats(withChange(-1), TODAY, lose).vsLastWeek).toEqual({ value: -1, toward: true, subLabel: null });
    expect(weightStats(withChange(0.2), TODAY, lose).vsLastWeek).toEqual({ value: 0.2, toward: false, subLabel: 'away from goal' });
  });
  test('gain colouring', () => {
    expect(weightStats(withChange(1), TODAY, gain).vsLastWeek).toEqual({ value: 1, toward: true, subLabel: null });
    expect(weightStats(withChange(-0.2), TODAY, gain).vsLastWeek).toEqual({ value: -0.2, toward: false, subLabel: 'away from goal' });
  });
  test('maintain steady', () => {
    expect(weightStats(withChange(-0.5), TODAY, maintain).vsLastWeek).toEqual({ value: -0.5, toward: true, subLabel: 'Steady' });
    expect(weightStats(withChange(-0.6), TODAY, maintain).vsLastWeek).toEqual({ value: -0.6, toward: false, subLabel: 'away from goal' });
  });
  test('rate4w uses the same rule', () => {
    const entries = [w('2026-11-04', 85), w('2026-11-10', 86), w(TODAY, 82)];
    expect(weightStats(entries, TODAY, lose).rate4w).toEqual({ value: -1.2, toward: true, subLabel: null });
    expect(weightStats(entries, TODAY, gain).rate4w).toEqual({ value: -1.2, toward: false, subLabel: 'away from goal' });
  });
  test('compares the rounded change', () => {
    // 80.04 vs 80: change rounds to 0.0, which is not below zero for lose.
    expect(weightStats([w('2026-11-24', 80.1), w(TODAY, 80.06)], TODAY, lose).vsLastWeek.toward).toBe(false);
  });
});

describe('to target', () => {
  test('distance', () => {
    const s = weightStats([w(TODAY, 82.6)], TODAY, lose);
    expect(s.toTarget).toEqual({ kind: 'distance', kg: 4.6 });
    expect(s.avg7Toward).toBe(false);
  });
  test('reached compares rounded values', () => {
    const s = weightStats([w(TODAY, 78.04)], TODAY, lose);
    expect(s.toTarget).toEqual({ kind: 'reached' });
    expect(s.avg7Toward).toBe(true);
    expect(weightStats([w(TODAY, 81.0)], TODAY, maintain).toTarget).toEqual({ kind: 'reached' });
    expect(weightStats([w(TODAY, 81.1)], TODAY, maintain).toTarget).toEqual({ kind: 'distance', kg: 1.1 });
  });
  test('no goal colours nothing', () => {
    const s = weightStats([w('2026-11-24', 83), w(TODAY, 82)], TODAY, null);
    expect(s.avg7Toward).toBe(false);
    expect(s.vsLastWeek).toEqual({ value: -1, toward: false, subLabel: null });
    expect(s.rate4w.toward).toBe(false);
    expect(s.rate4w.subLabel).toBeNull();
    expect(s.toTarget.kind).toBe('noGoal');
  });
});
