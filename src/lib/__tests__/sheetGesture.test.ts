import { describe, expect, test } from '@jest/globals';
import { dragOffset, releaseAction } from '../sheetGesture';

describe('dragOffset', () => {
  test('downward drag follows the finger', () => {
    expect(dragOffset(40)).toBe(40);
  });

  test('upward drag is damped to 20 percent', () => {
    expect(dragOffset(-40)).toBe(-8);
  });

  test('upward drag is capped at -16', () => {
    expect(dragOffset(-200)).toBe(-16);
  });
});

describe('releaseAction', () => {
  test('fast fling closes regardless of distance', () => {
    expect(releaseAction(10, 500, 400)).toBe('close');
  });

  test('dragged past 30 percent of height with no upward velocity closes', () => {
    expect(releaseAction(120, 0, 400)).toBe('close');
  });

  test('dragged past 30 percent but flicked upward stays', () => {
    expect(releaseAction(120, -50, 400)).toBe('stay');
  });

  test('just under the distance threshold and under the fling speed stays', () => {
    expect(releaseAction(119, 499, 400)).toBe('stay');
  });
});
