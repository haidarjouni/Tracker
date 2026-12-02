import { describe, expect, test } from '@jest/globals';
import { goalMeta, goalPreview, isReached } from '../goal';
import { weightStats } from '../stats';
import { formatKg, formatToGo } from '../units';

describe('isReached', () => {
  test('lose: avg at or below target', () => {
    expect(isReached('lose', 78.0, 78)).toBe(true);
    expect(isReached('lose', 78.04, 78)).toBe(true);
    expect(isReached('lose', 78.1, 78)).toBe(false);
  });
  test('gain: avg at or above target', () => {
    expect(isReached('gain', 85, 85)).toBe(true);
    expect(isReached('gain', 84.9, 85)).toBe(false);
  });
  test('maintain: within 1.0 kg either side', () => {
    expect(isReached('maintain', 81.0, 80)).toBe(true);
    expect(isReached('maintain', 79.0, 80)).toBe(true);
    expect(isReached('maintain', 81.1, 80)).toBe(false);
  });
});

describe('goalPreview', () => {
  test('no complete goal shows the average or asks for a direction', () => {
    expect(goalPreview(null, null, 82.6)).toBe('Your 7-day average is 82.6 kg.');
    expect(goalPreview('lose', null, 82.6)).toBe('Your 7-day average is 82.6 kg.');
    expect(goalPreview(null, 78, 82.6)).toBe('Choose lose, gain or maintain.');
  });
  test('distance to go', () => {
    expect(goalPreview('lose', 78, 82.6)).toBe('4.6 kg to go from your 7-day average of 82.6 kg.');
    expect(goalPreview('gain', 85, 82.6)).toBe('2.4 kg to go from your 7-day average of 82.6 kg.');
  });
  test('maintain tolerance', () => {
    expect(goalPreview('maintain', 80, 82.6)).toBe('Within 1.0 kg of 80.0 kg counts as on target.');
  });
  test('already reached', () => {
    expect(goalPreview('lose', 90, 82.6)).toBe('Your 7-day average of 82.6 kg already meets this goal.');
    expect(goalPreview('gain', 80, 82.6)).toBe('Your 7-day average of 82.6 kg already meets this goal.');
    expect(goalPreview('maintain', 82, 82.6)).toBe('Your 7-day average of 82.6 kg is already on target.');
  });
  test('goal helper without an average', () => {
    expect(goalPreview(null, null, null)).toBe('No weight logged yet.');
    expect(goalPreview('lose', null, null)).toBe('No weight logged yet.');
    expect(goalPreview(null, 78, null)).toBe('Choose lose, gain or maintain.');
    expect(goalPreview('lose', 78, null)).toBe('Log a weight to see how far you have to go.');
    expect(goalPreview('gain', 78, null)).toBe('Log a weight to see how far you have to go.');
    expect(goalPreview('maintain', 80, null)).toBe('Within 1.0 kg of 80.0 kg counts as on target.');
  });
});

describe('goalMeta', () => {
  test('one line per direction', () => {
    expect(goalMeta({ direction: 'lose', targetKg: 78 })).toBe('Goal: lose to 78.0 kg');
    expect(goalMeta({ direction: 'gain', targetKg: 85 })).toBe('Goal: gain to 85.0 kg');
    expect(goalMeta({ direction: 'maintain', targetKg: 80 })).toBe('Goal: maintain 80.0 kg');
  });
});

describe('imperial copy', () => {
  test('goalMeta in lb', () => {
    expect(goalMeta({ direction: 'lose', targetKg: 80 }, 'imperial')).toBe('Goal: lose to 176.4 lb');
    expect(goalMeta({ direction: 'maintain', targetKg: 80 }, 'imperial')).toBe('Goal: maintain 176.4 lb');
  });
  test('goalPreview in lb', () => {
    expect(goalPreview(null, null, 80, 'imperial')).toBe('Your 7-day average is 176.4 lb.');
    expect(goalPreview('lose', 70, 80, 'imperial')).toBe('22.1 lb to go from your 7-day average of 176.4 lb.');
    expect(goalPreview('maintain', 75, 80, 'imperial')).toBe('Within 2.2 lb of 165.3 lb counts as on target.');
    expect(goalPreview('lose', 90, 80, 'imperial')).toBe('Your 7-day average of 176.4 lb already meets this goal.');
  });
});

describe('to go matches the numbers on screen', () => {
  test('formatToGo is the difference of the two shown values', () => {
    const avg = weightStats([{ date: '2026-12-01', value: 82.5 }, { date: '2026-11-30', value: 82.6 }], '2026-12-01', null).avg7 as number;
    expect(formatKg(avg)).toBe('82.6');
    expect(formatToGo(avg, 78)).toBe('4.6');
    expect(goalPreview('lose', 78, avg)).toBe('4.6 kg to go from your 7-day average of 82.6 kg.');
  });
  test('imperial', () => {
    expect(formatToGo(82.64, 78, 'imperial')).toBe('10.2');
    expect(goalPreview('lose', 78, 82.64, 'imperial')).toBe('10.2 lb to go from your 7-day average of 182.2 lb.');
  });
  test('direction does not matter', () => {
    expect(formatToGo(82.6, 85)).toBe('2.4');
  });
});

describe('weight logged but none in the last 7 days', () => {
  test('keeps the Phase 1 copy', () => {
    expect(goalPreview(null, null, null, 'metric', true)).toBe('Choose lose, gain or maintain.');
    expect(goalPreview(null, 78, null, 'metric', true)).toBe('Choose lose, gain or maintain.');
    expect(goalPreview('lose', null, null, 'metric', true)).toBe('');
    expect(goalPreview('lose', 78, null, 'metric', true)).toBe('');
    expect(goalPreview('maintain', 80, null, 'metric', true)).toBe('');
  });
  test('no weight at all keeps the no-weight copy', () => {
    expect(goalPreview(null, null, null, 'metric', false)).toBe('No weight logged yet.');
    expect(goalPreview('lose', 78, null, 'metric', false)).toBe('Log a weight to see how far you have to go.');
  });
});
