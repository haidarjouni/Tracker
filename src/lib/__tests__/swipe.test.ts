import { describe, expect, test } from '@jest/globals';
import { swipeRelease, swipeStep } from '../swipe';

// Row width 400: arms at 160 (40%), disarms below 128 (32%), fling needs 80 (20%) and 1000 dp/s.
const W = 400;

describe('swipeStep', () => {
  test('arms at the delete point, not before', () => {
    expect(swipeStep(-159, W, false)).toEqual({ x: -159, armed: false });
    expect(swipeStep(-160, W, false)).toEqual({ x: -160, armed: true });
  });

  test('stays armed above the disarm point, disarms below it', () => {
    expect(swipeStep(-140, W, true)).toEqual({ x: -140, armed: true });
    expect(swipeStep(-127, W, true)).toEqual({ x: -127, armed: false });
  });

  test('clamps rightward travel to rest and leftward to the row width', () => {
    expect(swipeStep(30, W, false)).toEqual({ x: 0, armed: false });
    expect(swipeStep(-900, W, false)).toEqual({ x: -400, armed: true });
  });
});

describe('swipeRelease', () => {
  test('armed always deletes', () => {
    expect(swipeRelease(-170, 0, W, true)).toBe('delete');
  });

  test('a fast leftward fling past 20% deletes', () => {
    expect(swipeRelease(-100, -1100, W, false)).toBe('delete');
  });

  test('a fling under 20% goes back', () => {
    expect(swipeRelease(-60, -1100, W, false)).toBe('back');
  });

  test('a fling under 1 dp/ms goes back', () => {
    expect(swipeRelease(-100, -900, W, false)).toBe('back');
  });
});
