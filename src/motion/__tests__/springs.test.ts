import { describe, expect, test } from '@jest/globals';
import { spring } from '../springs';

describe('spring', () => {
  test('spatialFast uses the explicit physics set', () => {
    expect(spring('spatialFast', { velocity: 0 })).toMatchObject({
      mass: 1,
      stiffness: 1400,
      damping: 67.3,
      velocity: 0,
    });
  });

  test('clamp adds overshootClamping', () => {
    expect(spring('spatialDefault', { clamp: true }).overshootClamping).toBe(true);
    expect(spring('spatialDefault').overshootClamping).toBeUndefined();
  });
});
