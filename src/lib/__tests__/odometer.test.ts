import { describe, expect, test } from '@jest/globals';
import { planOdometer } from '../odometer';

describe('planOdometer', () => {
  test('same string needs no animation', () => {
    expect(planOdometer('82.4', '82.4', 82.4, 82.4)).toEqual({ kind: 'none' });
  });

  test('same length, digits change: roll down with changed digits marked', () => {
    expect(planOdometer('82.4', '82.1', 82.4, 82.1)).toEqual({
      kind: 'roll',
      changed: [false, false, false, true],
      direction: -1,
    });
  });

  test('length change crossfades', () => {
    expect(planOdometer('99.9', '100.0', 99.9, 100)).toEqual({ kind: 'crossfade' });
  });

  test('missing previous number crossfades', () => {
    expect(planOdometer('—', '82.4', null, 82.4)).toEqual({ kind: 'crossfade' });
  });

  test('sign characters roll up with the real minus sign', () => {
    expect(planOdometer('−0.4', '+0.3', -0.4, 0.3)).toEqual({
      kind: 'roll',
      changed: [true, false, false, true],
      direction: 1,
    });
  });

  test('same-length strings with equal numbers crossfade, no direction to roll', () => {
    expect(planOdometer('−0.0', '+0.0', 0, 0)).toEqual({ kind: 'crossfade' });
  });
});
