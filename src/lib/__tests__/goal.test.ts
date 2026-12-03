import { describe, expect, test } from '@jest/globals';
import { goalMeta, goalPreview, isReached, isWaistReached, waistGoalMeta, waistGoalPreview } from '../goal';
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

describe('isWaistReached', () => {
  test('lose: latest at or below target, on values rounded to 0.1', () => {
    expect(isWaistReached('lose', 88.0, 88)).toBe(true);
    expect(isWaistReached('lose', 88.04, 88)).toBe(true);
    expect(isWaistReached('lose', 88.1, 88)).toBe(false);
  });
  test('maintain: within 1.0 cm either side', () => {
    expect(isWaistReached('maintain', 89.0, 88)).toBe(true);
    expect(isWaistReached('maintain', 87.0, 88)).toBe(true);
    expect(isWaistReached('maintain', 89.1, 88)).toBe(false);
    expect(isWaistReached('maintain', 86.9, 88)).toBe(false);
  });
});

describe('waistGoalPreview', () => {
  test('no complete goal shows the latest or asks for a direction', () => {
    expect(waistGoalPreview(null, null, 91)).toBe('Your latest waist is 91.0 cm.');
    expect(waistGoalPreview('lose', null, 91)).toBe('Your latest waist is 91.0 cm.');
    expect(waistGoalPreview(null, 88, 91)).toBe('Choose lose or maintain.');
    expect(waistGoalPreview(null, null, null)).toBe('No waist logged yet.');
    expect(waistGoalPreview('maintain', null, null)).toBe('No waist logged yet.');
    expect(waistGoalPreview(null, 88, null)).toBe('Choose lose or maintain.');
  });
  test('lose: distance to go and already met', () => {
    expect(waistGoalPreview('lose', 88, 91)).toBe('3.0 cm to go from your latest waist of 91.0 cm.');
    expect(waistGoalPreview('lose', 88, 87.5)).toBe('Your latest waist of 87.5 cm already meets this goal.');
  });
  test('maintain: tolerance and already on target', () => {
    expect(waistGoalPreview('maintain', 88, 91)).toBe('Within 1.0 cm of 88.0 cm counts as on target.');
    expect(waistGoalPreview('maintain', 88, 88.4)).toBe('Your latest waist of 88.4 cm is already on target.');
  });
  test('no waist logged', () => {
    expect(waistGoalPreview('lose', 88, null)).toBe('Measure your waist to see how far you have to go.');
    expect(waistGoalPreview('maintain', 88, null)).toBe('Within 1.0 cm of 88.0 cm counts as on target.');
  });
  test('inches', () => {
    expect(waistGoalPreview(null, null, 91, 'imperial')).toBe('Your latest waist is 35.8 in.');
    expect(waistGoalPreview('lose', 88, 91, 'imperial')).toBe('1.2 in to go from your latest waist of 35.8 in.');
    expect(waistGoalPreview('maintain', 87.88, 91, 'imperial')).toBe('Within 0.4 in of 34.6 in counts as on target.');
  });
  test('a to-go that shows as 0.0 reads as met', () => {
    // 88.0 cm is above 87.9 cm, but both show as 34.6 in
    expect(waistGoalPreview('lose', 87.9, 88.0, 'imperial')).toBe('Your latest waist of 34.6 in already meets this goal.');
  });
});

describe('waistGoalMeta', () => {
  test('one line per direction, in cm and in', () => {
    expect(waistGoalMeta({ direction: 'lose', targetCm: 88 })).toBe('Goal: lose to 88.0 cm');
    expect(waistGoalMeta({ direction: 'maintain', targetCm: 88 })).toBe('Goal: maintain 88.0 cm');
    expect(waistGoalMeta({ direction: 'lose', targetCm: 88 }, 'imperial')).toBe('Goal: lose to 34.6 in');
    expect(waistGoalMeta({ direction: 'maintain', targetCm: 88 }, 'imperial')).toBe('Goal: maintain 34.6 in');
  });
});
