import { describe, expect, test } from '@jest/globals';
import {
  formatDeltaKg,
  formatKg,
  parseWeight,
  round1,
  spokenDeltaKg,
  resolveEditedKg,
  spokenKg,
  weightBounds,
  weightUnit,
  weightUnitSpoken,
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

describe('imperial', () => {
  test('180.0 lb round-trips through stored kg', () => {
    const parsed = parseWeight('180.0', 'imperial');
    expect(parsed.kind).toBe('ok');
    if (parsed.kind !== 'ok') return;
    expect(formatKg(parsed.kg, 'imperial')).toBe('180.0');
  });

  test('every 0.1 lb step reads back as typed', () => {
    for (let tenths = 441; tenths <= 8818; tenths++) {
      const typed = (tenths / 10).toFixed(1);
      const parsed = parseWeight(typed, 'imperial');
      expect(parsed.kind).toBe('ok');
      if (parsed.kind === 'ok') expect(formatKg(parsed.kg, 'imperial')).toBe(typed);
    }
  });

  test('bounds: 44.1 and 881.8 accepted, 44.0 and 881.9 rejected', () => {
    expect(parseWeight('44.1', 'imperial').kind).toBe('ok');
    expect(parseWeight('881.8', 'imperial').kind).toBe('ok');
    expect(parseWeight('44.0', 'imperial')).toEqual({ kind: 'range' });
    expect(parseWeight('881.9', 'imperial')).toEqual({ kind: 'range' });
  });

  test('parsed bounds stay inside the stored 20-400 kg range', () => {
    const lo = parseWeight('44.1', 'imperial');
    const hi = parseWeight('881.8', 'imperial');
    if (lo.kind !== 'ok' || hi.kind !== 'ok') throw new Error('bounds must parse');
    expect(lo.kg).toBeGreaterThanOrEqual(20);
    expect(hi.kg).toBeLessThanOrEqual(400);
  });

  test('kg is not rounded', () => {
    expect(parseWeight('176.4', 'imperial')).toEqual({ kind: 'ok', kg: 176.4 * 0.45359237 });
  });

  test('comma decimal and other parse failures', () => {
    expect(parseWeight('180,5', 'imperial')).toEqual({ kind: 'ok', kg: 180.5 * 0.45359237 });
    expect(parseWeight('', 'imperial')).toEqual({ kind: 'empty' });
    expect(parseWeight('abc', 'imperial')).toEqual({ kind: 'nan' });
  });

  test('format, delta and spoken use lb', () => {
    expect(formatKg(80, 'imperial')).toBe('176.4');
    expect(formatDeltaKg(-0.5, 'imperial')).toBe('−1.1');
    expect(formatDeltaKg(0.01, 'imperial')).toBe('0.0');
    expect(spokenKg(80, 'imperial')).toBe('176.4 pounds');
    expect(spokenDeltaKg(0.5, 'imperial')).toBe('plus 1.1 pounds');
    expect(spokenDeltaKg(-0.01, 'imperial')).toBe('0.0 pounds');
  });

  test('unit labels and bounds', () => {
    expect(weightUnit('metric')).toBe('kg');
    expect(weightUnit('imperial')).toBe('lb');
    expect(weightUnitSpoken('metric')).toBe('kilograms');
    expect(weightUnitSpoken('imperial')).toBe('pounds');
    expect(weightBounds('metric')).toEqual({ min: 20, max: 400 });
    expect(weightBounds('imperial')).toEqual({ min: 44.1, max: 881.8 });
  });
});

describe('resolveEditedKg', () => {
  test('untouched imperial edit keeps the stored kg', () => {
    expect(resolveEditedKg('176.4', 80, 'imperial')).toEqual({ kind: 'ok', kg: 80 });
  });

  test('changed imperial edit returns the parsed kg', () => {
    expect(resolveEditedKg('176.5', 80, 'imperial')).toEqual({ kind: 'ok', kg: 176.5 * 0.45359237 });
  });

  test('metric untouched keeps an unrounded stored kg', () => {
    expect(resolveEditedKg('81.6', 81.6466266)).toEqual({ kind: 'ok', kg: 81.6466266 });
    expect(resolveEditedKg('81.7', 81.6466266)).toEqual({ kind: 'ok', kg: 81.7 });
  });

  test('non-ok parse results pass through', () => {
    expect(resolveEditedKg('', 80, 'imperial')).toEqual({ kind: 'empty' });
    expect(resolveEditedKg('x', 80)).toEqual({ kind: 'nan' });
    expect(resolveEditedKg('900', 80, 'imperial')).toEqual({ kind: 'range' });
  });
});
