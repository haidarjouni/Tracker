import { describe, expect, test } from '@jest/globals';
import { nearestIndex, stepIndex } from '../scrub';

describe('nearestIndex', () => {
  test('empty gives -1', () => {
    expect(nearestIndex([], 5)).toBe(-1);
  });
  test('one day always index 0', () => {
    expect(nearestIndex([10], -50)).toBe(0);
    expect(nearestIndex([10], 99)).toBe(0);
  });
  test('before first and after last clamp to the ends', () => {
    const days = [10, 12, 20];
    expect(nearestIndex(days, 0)).toBe(0);
    expect(nearestIndex(days, 100)).toBe(2);
  });
  test('exact match', () => {
    expect(nearestIndex([10, 12, 20], 12)).toBe(1);
  });
  test('between days picks the closer one', () => {
    const days = [10, 12, 20];
    expect(nearestIndex(days, 11.4)).toBe(1);
    expect(nearestIndex(days, 13)).toBe(1);
    expect(nearestIndex(days, 17)).toBe(2);
  });
  test('tie picks the earlier day', () => {
    expect(nearestIndex([10, 20], 15)).toBe(0);
  });
});

describe('stepIndex', () => {
  test('steps up and down', () => {
    expect(stepIndex(2, 1, 5)).toBe(3);
    expect(stepIndex(2, -1, 5)).toBe(1);
  });
  test('clamps at both ends', () => {
    expect(stepIndex(0, -1, 5)).toBe(0);
    expect(stepIndex(4, 1, 5)).toBe(4);
  });
  test('empty list gives -1', () => {
    expect(stepIndex(0, 1, 0)).toBe(-1);
  });
});
