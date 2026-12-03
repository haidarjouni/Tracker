import { describe, expect, test } from '@jest/globals';
import type { WaistGoal } from '../goal';
import type { Entry } from '../stats';
import { waistPrompt, waistStats } from '../waist';

const TODAY = '2026-12-01';
const e = (date: string, value: number): Entry => ({ date, value });
const lose: WaistGoal = { direction: 'lose', targetCm: 88 };
const maintain: WaistGoal = { direction: 'maintain', targetCm: 88 };

describe('waistPrompt', () => {
  test('no entries: never', () => {
    expect(waistPrompt([], TODAY)).toEqual({ kind: 'never' });
  });
  test('latest 6 days old: not due', () => {
    expect(waistPrompt([e('2026-11-25', 91)], TODAY)).toBeNull();
  });
  test('latest 7 days old: due, with days and value', () => {
    expect(waistPrompt([e('2026-11-24', 91)], TODAY)).toEqual({ kind: 'due', days: 7, cm: 91 });
    expect(waistPrompt([e('2026-11-10', 92), e('2026-11-22', 91)], TODAY)).toEqual({ kind: 'due', days: 9, cm: 91 });
  });
  test('today: not due', () => {
    expect(waistPrompt([e(TODAY, 91)], TODAY)).toBeNull();
  });
  test('a future-dated entry is not due', () => {
    expect(waistPrompt([e('2026-12-05', 91)], TODAY)).toBeNull();
  });
  test('counts calendar days across a month and year boundary', () => {
    expect(waistPrompt([e('2025-12-01', 91)], TODAY)).toEqual({ kind: 'due', days: 365, cm: 91 });
  });
});

describe('waistStats latest', () => {
  test('none', () => {
    const s = waistStats([], null, 'metric');
    expect(s.latest).toBeNull();
    expect(s.vsPrevious).toEqual({ value: null, toward: false, subLabel: null });
    expect(s.toTarget).toEqual({ kind: 'noGoal' });
  });
  test('latest is the last entry', () => {
    expect(waistStats([e('2026-11-17', 92), e('2026-11-24', 91)], null, 'metric').latest).toEqual({ date: '2026-11-24', cm: 91 });
  });
});

describe('waistStats vsPrevious', () => {
  test('one entry: no change', () => {
    const s = waistStats([e('2026-11-24', 91)], lose, 'metric');
    expect(s.vsPrevious).toEqual({ value: null, toward: false, subLabel: null });
  });
  test('no goal: signed change, not coloured', () => {
    const s = waistStats([e('2026-11-17', 92), e('2026-11-24', 91)], null, 'metric');
    expect(s.vsPrevious.value).toBeCloseTo(-1, 10);
    expect(s.vsPrevious.toward).toBe(false);
    expect(s.vsPrevious.subLabel).toBeNull();
  });
  test('lose: down is toward, up is away', () => {
    const down = waistStats([e('2026-11-17', 92), e('2026-11-24', 91)], lose, 'metric').vsPrevious;
    expect(down.toward).toBe(true);
    expect(down.subLabel).toBeNull();
    const up = waistStats([e('2026-11-17', 91), e('2026-11-24', 91.3)], lose, 'metric').vsPrevious;
    expect(up.toward).toBe(false);
    expect(up.subLabel).toBe('away from goal');
  });
  test('lose: a change of 0.0 is away', () => {
    const s = waistStats([e('2026-11-17', 91), e('2026-11-24', 91)], lose, 'metric').vsPrevious;
    expect(s.toward).toBe(false);
    expect(s.subLabel).toBe('away from goal');
  });
  test('lose in inches: a change that shows as 0.0 is not toward', () => {
    // -0.1 cm shows as 0.0 in
    const s = waistStats([e('2026-11-17', 91.1), e('2026-11-24', 91)], lose, 'imperial').vsPrevious;
    expect(s.toward).toBe(false);
    expect(s.subLabel).toBe('away from goal');
    expect(waistStats([e('2026-11-17', 91.1), e('2026-11-24', 91)], lose, 'metric').vsPrevious.toward).toBe(true);
  });
  test('maintain in inches: steadiness is judged in cm, not on the shown inches', () => {
    // 0.5 cm shows as 0.2 in, 0.6 cm as 0.2 in too: same display, different verdict
    const steady = waistStats([e('2026-11-17', 91), e('2026-11-24', 91.5)], maintain, 'imperial').vsPrevious;
    expect(steady.toward).toBe(true);
    expect(steady.subLabel).toBe('Steady');
    const away = waistStats([e('2026-11-17', 91), e('2026-11-24', 91.6)], maintain, 'imperial').vsPrevious;
    expect(away.toward).toBe(false);
    expect(away.subLabel).toBe('away from goal');
  });
  test('maintain: steady at 0.5 cm, not at 0.6', () => {
    const steady = waistStats([e('2026-11-17', 91), e('2026-11-24', 91.5)], maintain, 'metric').vsPrevious;
    expect(steady.toward).toBe(true);
    expect(steady.subLabel).toBe('Steady');
    const down = waistStats([e('2026-11-17', 91), e('2026-11-24', 90.5)], maintain, 'metric').vsPrevious;
    expect(down.subLabel).toBe('Steady');
    const away = waistStats([e('2026-11-17', 91), e('2026-11-24', 91.6)], maintain, 'metric').vsPrevious;
    expect(away.toward).toBe(false);
    expect(away.subLabel).toBe('away from goal');
  });
});

describe('waistStats toTarget', () => {
  test('no goal', () => {
    expect(waistStats([e(TODAY, 91)], null, 'metric').toTarget).toEqual({ kind: 'noGoal' });
  });
  test('lose: distance, then reached', () => {
    const far = waistStats([e(TODAY, 91)], lose, 'metric').toTarget;
    expect(far).toMatchObject({ kind: 'distance' });
    expect((far as { value: number }).value).toBeCloseTo(3, 10);
    expect(waistStats([e(TODAY, 88)], lose, 'metric').toTarget).toEqual({ kind: 'reached' });
    expect(waistStats([e(TODAY, 87.5)], lose, 'metric').toTarget).toEqual({ kind: 'reached' });
  });
  test('maintain: on target at 1.0 cm, distance beyond', () => {
    expect(waistStats([e(TODAY, 89)], maintain, 'metric').toTarget).toEqual({ kind: 'reached' });
    expect(waistStats([e(TODAY, 87)], maintain, 'metric').toTarget).toEqual({ kind: 'reached' });
    const far = waistStats([e(TODAY, 89.6)], maintain, 'metric').toTarget as { kind: string; value: number };
    expect(far.kind).toBe('distance');
    expect(far.value).toBeCloseTo(1.6, 10);
  });
  test('reached by rounding in inches', () => {
    // 88.0 cm is above 87.9 cm, but both show as 34.6 in
    const goal: WaistGoal = { direction: 'lose', targetCm: 87.9 };
    expect(waistStats([e(TODAY, 88.0)], goal, 'metric').toTarget.kind).toBe('distance');
    expect(waistStats([e(TODAY, 88.0)], goal, 'imperial').toTarget).toEqual({ kind: 'reached' });
  });
});
