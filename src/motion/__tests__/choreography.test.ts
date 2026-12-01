import { describe, expect, test } from '@jest/globals';
import { delays } from '../choreography';

describe('delays', () => {
  test('sheet, log card changed', () => {
    expect(delays('sheet', true)).toEqual({ card: 100, stats: 160, snackbar: 200 });
  });

  test('sheet, log card unchanged', () => {
    expect(delays('sheet', false)).toEqual({ card: 100, stats: 100, snackbar: 200 });
  });

  test('undo ignores the card flag', () => {
    expect(delays('undo', true)).toEqual({ card: 0, stats: 60, snackbar: 0 });
    expect(delays('undo', false)).toEqual({ card: 0, stats: 60, snackbar: 0 });
  });
});
