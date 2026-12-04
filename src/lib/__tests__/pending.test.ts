import { describe, expect, test } from '@jest/globals';
import { pendingHold } from '../pending';

// show after 150 ms, stay at least 250 ms once shown (so until 400 ms from the press)
describe('pendingHold', () => {
  test('a list that commits before the show-after draws nothing', () => {
    expect(pendingHold(0, 150, 250)).toBeNull();
    expect(pendingHold(149, 150, 250)).toBeNull();
  });
  test('a commit just after the treatment showed waits out the minimum', () => {
    expect(pendingHold(150, 150, 250)).toBe(250);
    expect(pendingHold(200, 150, 250)).toBe(200);
  });
  test('a slow commit lifts at once', () => {
    expect(pendingHold(400, 150, 250)).toBe(0);
    expect(pendingHold(560, 150, 250)).toBe(0);
  });
});
