import { describe, expect, test } from '@jest/globals';
import {
  formatDeltaKg,
  formatKg,
  parseWeight,
  round1,
  spokenDeltaKg,
  spokenKg,
} from '../units';

describe('formatKg', () => {
  test('one decimal', () => {
    expect(formatKg(82.44)).toBe('82.4');
    expect(formatKg(100)).toBe('100.0');
  });
});

describe('formatDeltaKg', () => {
  test('true minus sign and plus sign', () => {
    expect(formatDeltaKg(-0.4)).toBe('−0.4');
    expect(formatDeltaKg(0.3)).toBe('+0.3');
  });

  test('formatDeltaKg never shows minus zero', () => {
    expect(formatDeltaKg(-0.04)).toBe('0.0');
    expect(formatDeltaKg(0)).toBe('0.0');
  });
});

describe('spoken weight', () => {
  test('spokenKg', () => {
    expect(spokenKg(82.4)).toBe('82.4 kilograms');
  });

  test('spokenDeltaKg', () => {
    expect(spokenDeltaKg(-0.4)).toBe('minus 0.4 kilograms');
    expect(spokenDeltaKg(0.3)).toBe('plus 0.3 kilograms');
    expect(spokenDeltaKg(-0.04)).toBe('0.0 kilograms');
  });
});

describe('parseWeight edge cases', () => {
  test('comma decimal separator', () => {
    expect(parseWeight('82,4')).toEqual({ kind: 'ok', kg: 82.4 });
  });

  test('trims surrounding whitespace', () => {
    expect(parseWeight(' 82.4 ')).toEqual({ kind: 'ok', kg: 82.4 });
  });

  test('trailing dot is accepted', () => {
    expect(parseWeight('82.')).toEqual({ kind: 'ok', kg: 82 });
  });

  test('leading dot below range is out of range', () => {
    expect(parseWeight('.5')).toEqual({ kind: 'range' });
  });

  test('inner spaces, letters and exponents are not numbers', () => {
    expect(parseWeight('8 2')).toEqual({ kind: 'nan' });
    expect(parseWeight('abc')).toEqual({ kind: 'nan' });
    expect(parseWeight('1e2')).toEqual({ kind: 'nan' });
  });

  test('blank input is empty', () => {
    expect(parseWeight('')).toEqual({ kind: 'empty' });
    expect(parseWeight('  ')).toEqual({ kind: 'empty' });
  });

  test('range is checked after rounding to 0.1', () => {
    expect(parseWeight('19.96')).toEqual({ kind: 'ok', kg: 20 });
    expect(parseWeight('400.04')).toEqual({ kind: 'ok', kg: 400 });
    expect(parseWeight('400.1')).toEqual({ kind: 'range' });
    expect(parseWeight('19.9')).toEqual({ kind: 'range' });
  });

  test('rounds half values with round1', () => {
    expect(parseWeight('82.45')).toEqual({ kind: 'ok', kg: round1(82.45) });
  });
});
