import { describe, expect, test } from '@jest/globals';
import { addDays } from '../dates';
import { goalPreview } from '../goal';
import { stepsStats, weightStats, type Entry } from '../stats';
import { parseWeight } from '../units';

const TODAY = '2026-12-01';
const w = (date: string, value: number): Entry => ({ date, value });
const lose = { direction: 'lose', targetKg: 78 } as const;
const gain = { direction: 'gain', targetKg: 85 } as const;
const maintain = { direction: 'maintain', targetKg: 80 } as const;

// Change values are unrounded; shape() rounds them to 0.1 for exact comparisons.
const shape = (s: { value: number | null; toward: boolean; subLabel: string | null }) => ({ ...s, value: s.value === null ? null : Math.round(s.value * 10) / 10 });

// Two entries one week apart: vsLastWeek.value equals (this week - last week) = change.
const withChange = (change: number) => [w('2026-11-24', 80), w(TODAY, 80 + change)];

describe('avg7', () => {
  test('avg7 uses today and the 6 days before', () => {
    const s = weightStats([w('2026-11-24', 100), w('2026-11-25', 80), w(TODAY, 82)], TODAY, null);
    expect(s.avg7).toBe(81);
  });

  test('avg7 is not rounded', () => {
    expect(weightStats([w(TODAY, 82.04), w('2026-11-30', 82.07)], TODAY, null).avg7).toBeCloseTo(82.055, 10);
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
    expect(weightStats([w('2026-11-24', 83), w(TODAY, 82)], TODAY, null).vsLastWeek.value).toBeCloseTo(-1, 10);
  });
  test('null without last week data', () => {
    expect(weightStats([w(TODAY, 82)], TODAY, null).vsLastWeek.value).toBeNull();
  });
});

describe('4-week rate', () => {
  const base = [w('2026-11-04', 85), w('2026-11-10', 86), w(TODAY, 82)];
  test('avg7 minus mean of the 4-week window, over 3 weeks', () => {
    expect(weightStats(base, TODAY, null).rate4w.value).toBeCloseTo(-3.5 / 3, 10);
  });
  test('entries outside the window change nothing', () => {
    const s = weightStats([...base, w('2026-11-03', 50), w('2026-11-11', 50)], TODAY, null);
    expect(s.rate4w.value).toBeCloseTo(-3.5 / 3, 10);
  });
  test('null with an empty window', () => {
    expect(weightStats([w(TODAY, 82)], TODAY, null).rate4w.value).toBeNull();
  });
});

describe('goal colouring of changes', () => {
  test('lose colouring', () => {
    expect(shape(weightStats(withChange(-1), TODAY, lose).vsLastWeek)).toEqual({ value: -1, toward: true, subLabel: null });
    expect(shape(weightStats(withChange(0.2), TODAY, lose).vsLastWeek)).toEqual({ value: 0.2, toward: false, subLabel: 'away from goal' });
  });
  test('gain colouring', () => {
    expect(shape(weightStats(withChange(1), TODAY, gain).vsLastWeek)).toEqual({ value: 1, toward: true, subLabel: null });
    expect(shape(weightStats(withChange(-0.2), TODAY, gain).vsLastWeek)).toEqual({ value: -0.2, toward: false, subLabel: 'away from goal' });
  });
  test('maintain steady', () => {
    expect(shape(weightStats(withChange(-0.5), TODAY, maintain).vsLastWeek)).toEqual({ value: -0.5, toward: true, subLabel: 'Steady' });
    expect(shape(weightStats(withChange(-0.6), TODAY, maintain).vsLastWeek)).toEqual({ value: -0.6, toward: false, subLabel: 'away from goal' });
  });
  test('rate4w uses the same rule', () => {
    const entries = [w('2026-11-04', 85), w('2026-11-10', 86), w(TODAY, 82)];
    expect(shape(weightStats(entries, TODAY, lose).rate4w)).toEqual({ value: -1.2, toward: true, subLabel: null });
    expect(shape(weightStats(entries, TODAY, gain).rate4w)).toEqual({ value: -1.2, toward: false, subLabel: 'away from goal' });
  });
  test('compares the rounded change', () => {
    // 80.04 vs 80: change rounds to 0.0, which is not below zero for lose.
    expect(weightStats([w('2026-11-24', 80.1), w(TODAY, 80.06)], TODAY, lose).vsLastWeek.toward).toBe(false);
  });
});

describe('to target', () => {
  test('distance is the unrounded gap, so display rounds once', () => {
    const s = weightStats([w(TODAY, 82.64)], TODAY, { direction: 'lose', targetKg: 78.04 });
    expect((s.toTarget as { value: number }).value).toBeCloseTo(4.6, 10);
    const t = weightStats([w(TODAY, 82.64)], TODAY, { direction: 'lose', targetKg: 78.0001 });
    expect((t.toTarget as { value: number }).value).toBeCloseTo(4.6399, 10);
  });
  test('distance', () => {
    const s = weightStats([w(TODAY, 82.6)], TODAY, lose);
    expect(s.toTarget).toMatchObject({ kind: 'distance' });
    expect((s.toTarget as { value: number }).value).toBeCloseTo(4.6, 10);
    expect(s.avg7Toward).toBe(false);
  });
  test('reached compares rounded values', () => {
    const s = weightStats([w(TODAY, 78.04)], TODAY, lose);
    expect(s.toTarget).toEqual({ kind: 'reached' });
    expect(s.avg7Toward).toBe(true);
    expect(weightStats([w(TODAY, 81.0)], TODAY, maintain).toTarget).toEqual({ kind: 'reached' });
    const far = weightStats([w(TODAY, 81.1)], TODAY, maintain).toTarget as { kind: string; value: number };
    expect(far.kind).toBe('distance');
    expect(far.value).toBeCloseTo(1.1, 10);
  });
  test('no goal colours nothing', () => {
    const s = weightStats([w('2026-11-24', 83), w(TODAY, 82)], TODAY, null);
    expect(s.avg7Toward).toBe(false);
    expect(shape(s.vsLastWeek)).toEqual({ value: -1, toward: false, subLabel: null });
    expect(s.rate4w.toward).toBe(false);
    expect(s.rate4w.subLabel).toBeNull();
    expect(s.toTarget.kind).toBe('noGoal');
  });
});

describe('shown to-go of 0.0 counts as reached', () => {
  const lb = (text: string) => {
    const p = parseWeight(text, 'imperial');
    if (p.kind !== 'ok') throw new Error('parse');
    return p.kg;
  };
  const entries = [w('2026-11-30', lb('172.2')), w(TODAY, lb('172.3'))];
  const gainLb = { direction: 'gain', targetKg: lb('172.3') } as const;

  test('imperial: reached, coloured toward', () => {
    const s = weightStats(entries, TODAY, gainLb, 'imperial');
    expect(s.toTarget).toEqual({ kind: 'reached' });
    expect(s.avg7Toward).toBe(true);
  });
  test('the kg comparison alone says not reached', () => {
    expect(weightStats(entries, TODAY, gainLb).toTarget.kind).toBe('distance');
  });
  test('goalPreview gives the reached copy, never 0.0 to go', () => {
    const avg = weightStats(entries, TODAY, gainLb, 'imperial').avg7;
    expect(goalPreview('gain', gainLb.targetKg, avg, 'imperial')).toBe(
      'Your 7-day average of 172.3 lb already meets this goal.',
    );
  });
});

describe('stepsStats', () => {
  const T = 10000;
  const s = (day: string, value: number): Entry => ({ date: day, value });
  const STEPS_TODAY = '2026-12-03';
  const ago = (n: number) => addDays(STEPS_TODAY, -n);

  test('no entries: every stat is empty', () => {
    expect(stepsStats([], STEPS_TODAY, T)).toEqual({ avg7: null, avg7Hit: false, vsLastWeek: null, goalHit: 0 });
  });

  test('avg7 is the mean of logged days, unlogged days skipped', () => {
    // Four days logged in the window: 6000, 9000, 12000, 3000 → mean 7500, not 30000 / 7.
    const entries = [s(ago(6), 6000), s(ago(4), 9000), s(ago(1), 12000), s(STEPS_TODAY, 3000)];
    expect(stepsStats(entries, STEPS_TODAY, T).avg7).toBe(7500);
  });

  test('avg7 window is today-6..today: today-6 in, today-7 out', () => {
    const entries = [s(ago(7), 90000), s(ago(6), 1000), s(STEPS_TODAY, 2000)];
    expect(stepsStats(entries, STEPS_TODAY, T).avg7).toBe(1500);
  });

  test('avg7 is rounded to a whole step, halves go up', () => {
    expect(stepsStats([s(ago(1), 8000), s(STEPS_TODAY, 8000), s(ago(2), 8001)], STEPS_TODAY, T).avg7).toBe(8000);
    expect(stepsStats([s(ago(1), 8000), s(STEPS_TODAY, 8001)], STEPS_TODAY, T).avg7).toBe(8001);
  });

  test('avg7 null when the last 7 days are empty', () => {
    const r = stepsStats([s(ago(8), 9000)], STEPS_TODAY, T);
    expect(r.avg7).toBeNull();
    expect(r.avg7Hit).toBe(false);
    expect(r.vsLastWeek).toBeNull();
    expect(r.goalHit).toBe(0);
  });

  test('avg7Hit: at the target counts, one below does not', () => {
    expect(stepsStats([s(STEPS_TODAY, 10000)], STEPS_TODAY, T).avg7Hit).toBe(true);
    expect(stepsStats([s(STEPS_TODAY, 9999)], STEPS_TODAY, T).avg7Hit).toBe(false);
  });

  test('avg7Hit compares the rounded average', () => {
    // 9999.5 rounds to 10000, so it hits a 10000 target.
    expect(stepsStats([s(ago(1), 9999), s(STEPS_TODAY, 10000)], STEPS_TODAY, T).avg7).toBe(10000);
    expect(stepsStats([s(ago(1), 9999), s(STEPS_TODAY, 10000)], STEPS_TODAY, T).avg7Hit).toBe(true);
  });

  test('vsLastWeek subtracts the two rounded whole-step means', () => {
    // Last week: 8000 and 8001 → 8000.5 → 8001. This week: 9000. 9000 - 8001 = 999 (not 999.5 rounded later).
    const entries = [s(ago(7), 8000), s(ago(13), 8001), s(STEPS_TODAY, 9000)];
    expect(stepsStats(entries, STEPS_TODAY, T).vsLastWeek).toBe(999);
  });

  test('vsLastWeek last-week window is today-13..today-7: today-13 in, today-14 out', () => {
    const entries = [s(ago(14), 90000), s(ago(13), 4000), s(ago(7), 6000), s(STEPS_TODAY, 9000)];
    expect(stepsStats(entries, STEPS_TODAY, T).vsLastWeek).toBe(9000 - 5000);
  });

  test('vsLastWeek is null with no entries this week', () => {
    const r = stepsStats([s(ago(7), 8000)], STEPS_TODAY, T);
    expect(r.avg7).toBeNull();
    expect(r.vsLastWeek).toBeNull();
  });

  test('vsLastWeek is null with no entries last week', () => {
    const r = stepsStats([s(STEPS_TODAY, 8000)], STEPS_TODAY, T);
    expect(r.avg7).toBe(8000);
    expect(r.vsLastWeek).toBeNull();
  });

  test('vsLastWeek can be negative and zero', () => {
    expect(stepsStats([s(ago(7), 9000), s(STEPS_TODAY, 7000)], STEPS_TODAY, T).vsLastWeek).toBe(-2000);
    expect(stepsStats([s(ago(7), 9000), s(STEPS_TODAY, 9000)], STEPS_TODAY, T).vsLastWeek).toBe(0);
  });

  test('goalHit counts days at or above target, value == target counts', () => {
    const entries = [s(ago(6), 10000), s(ago(5), 9999), s(ago(4), 12000), s(STEPS_TODAY, 10000)];
    expect(stepsStats(entries, STEPS_TODAY, T).goalHit).toBe(3);
  });

  test('goalHit: unlogged days are not hit and do not count', () => {
    // Two logged days, both hit, out of seven: goal hit is 2.
    expect(stepsStats([s(ago(3), 15000), s(STEPS_TODAY, 10000)], STEPS_TODAY, T).goalHit).toBe(2);
  });

  test('goalHit is 7 when every day in the window hits', () => {
    const entries = [0, 1, 2, 3, 4, 5, 6].map((n) => s(ago(n), 20000));
    expect(stepsStats(entries, STEPS_TODAY, T).goalHit).toBe(7);
  });

  test('goalHit ignores days outside the window', () => {
    const entries = [s(ago(7), 20000), s(ago(14), 20000), s(STEPS_TODAY, 1000)];
    expect(stepsStats(entries, STEPS_TODAY, T).goalHit).toBe(0);
  });
});
