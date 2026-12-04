import { describe, expect, test } from '@jest/globals';
import { cellMotion } from '../rowMotion';

describe('cellMotion', () => {
  test('nothing moves outside a delete or an Undo (filter switches stay instant)', () => {
    expect(cellMotion(null, false)).toEqual({ layout: null, entering: null, exiting: null });
  });
  test('delete: the row fades and the rows below follow after delay-follow, on springs', () => {
    expect(cellMotion('delete', false)).toEqual({
      layout: { kind: 'spring', delay: 100 },
      entering: null,
      exiting: { kind: 'spring', delay: 100 },
    });
  });
  test('Undo: the space opens and the row fades in at once', () => {
    expect(cellMotion('undo', false)).toEqual({
      layout: { kind: 'spring', delay: 0 },
      entering: { kind: 'spring', delay: 0 },
      exiting: null,
    });
  });
  test('reduced motion: delete fades quickly then the gap closes instantly; Undo is instant', () => {
    expect(cellMotion('delete', true)).toEqual({
      layout: { kind: 'cut', delay: 120 },
      entering: null,
      exiting: { kind: 'quick', delay: 0 },
    });
    expect(cellMotion('undo', true)).toEqual({ layout: null, entering: null, exiting: null });
  });
});
