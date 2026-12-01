import { describe, expect, test } from '@jest/globals';
import { goalMeta, goalPreview, isReached } from '../goal';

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
    expect(goalPreview(null, null, null)).toBe('Choose lose, gain or maintain.');
    expect(goalPreview('lose', 78, null)).toBe('');
  });
});

describe('goalMeta', () => {
  test('one line per direction', () => {
    expect(goalMeta({ direction: 'lose', targetKg: 78 })).toBe('Goal: lose to 78.0 kg');
    expect(goalMeta({ direction: 'gain', targetKg: 85 })).toBe('Goal: gain to 85.0 kg');
    expect(goalMeta({ direction: 'maintain', targetKg: 80 })).toBe('Goal: maintain 80.0 kg');
  });
});
