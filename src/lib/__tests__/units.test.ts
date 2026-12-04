import { describe, expect, test } from '@jest/globals';
import {
  formatDelta,
  formatDeltaKg,
  formatKg,
  formatSignedSteps,
  formatToGoValue,
  formatValue,
  inUnit,
  inputText,
  parseValue,
  parseWeight,
  resolveEditedValue,
  round1,
  spokenDelta,
  spokenDeltaKg,
  spokenSignedSteps,
  resolveEditedKg,
  spokenKg,
  spokenValue,
  unitOf,
  unitSpoken,
  valueBounds,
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

describe('generic per-metric helpers', () => {
  test('unit labels', () => {
    expect(unitOf('weight', 'metric')).toBe('kg');
    expect(unitOf('weight', 'imperial')).toBe('lb');
    expect(unitOf('waist', 'metric')).toBe('cm');
    expect(unitOf('waist', 'imperial')).toBe('in');
    expect(unitOf('steps', 'imperial')).toBe('steps');
    expect(unitSpoken('weight', 'metric')).toBe('kilograms');
    expect(unitSpoken('weight', 'imperial')).toBe('pounds');
    expect(unitSpoken('waist', 'metric')).toBe('centimetres');
    expect(unitSpoken('waist', 'imperial')).toBe('inches');
    expect(unitSpoken('steps', 'metric')).toBe('steps');
  });

  test('bounds per metric and unit system', () => {
    expect(valueBounds('weight', 'metric')).toEqual({ min: 20, max: 400 });
    expect(valueBounds('weight', 'imperial')).toEqual({ min: 44.1, max: 881.8 });
    expect(valueBounds('waist', 'metric')).toEqual({ min: 30, max: 250 });
    expect(valueBounds('waist', 'imperial')).toEqual({ min: 11.9, max: 98.4 });
    expect(valueBounds('steps', 'metric')).toEqual({ min: 0, max: 100000 });
    expect(valueBounds('steps', 'imperial')).toEqual({ min: 0, max: 100000 });
  });

  test('weight delegates: parseValue returns metric value', () => {
    expect(parseValue('weight', '82,4', 'metric')).toEqual({ kind: 'ok', value: 82.4 });
    expect(parseValue('weight', '180.5', 'imperial')).toEqual({ kind: 'ok', value: 180.5 * 0.45359237 });
  });
});

describe('waist', () => {
  test('metric edges: 30 and 250 accepted, 29.9 and 250.1 rejected', () => {
    expect(parseValue('waist', '30', 'metric')).toEqual({ kind: 'ok', value: 30 });
    expect(parseValue('waist', '250', 'metric')).toEqual({ kind: 'ok', value: 250 });
    expect(parseValue('waist', '29.9', 'metric')).toEqual({ kind: 'range' });
    expect(parseValue('waist', '250.1', 'metric')).toEqual({ kind: 'range' });
  });

  test('metric rounds to 1 decimal before the range check, accepts a comma', () => {
    expect(parseValue('waist', '29.96', 'metric')).toEqual({ kind: 'ok', value: 30 });
    expect(parseValue('waist', '91,5', 'metric')).toEqual({ kind: 'ok', value: 91.5 });
    expect(parseValue('waist', '', 'metric')).toEqual({ kind: 'empty' });
    expect(parseValue('waist', 'abc', 'metric')).toEqual({ kind: 'nan' });
  });

  test('imperial edges: 11.9 and 98.4 accepted, 11.8 and 98.5 rejected', () => {
    expect(parseValue('waist', '11.9', 'imperial').kind).toBe('ok');
    expect(parseValue('waist', '98.4', 'imperial').kind).toBe('ok');
    expect(parseValue('waist', '11.8', 'imperial')).toEqual({ kind: 'range' });
    expect(parseValue('waist', '98.5', 'imperial')).toEqual({ kind: 'range' });
  });

  test('imperial value is cm, unrounded, and stays inside 30-250', () => {
    expect(parseValue('waist', '36.0', 'imperial')).toEqual({ kind: 'ok', value: 36 * 2.54 });
    const lo = parseValue('waist', '11.9', 'imperial');
    const hi = parseValue('waist', '98.4', 'imperial');
    if (lo.kind !== 'ok' || hi.kind !== 'ok') throw new Error('bounds must parse');
    expect(lo.value).toBeGreaterThanOrEqual(30);
    expect(hi.value).toBeLessThanOrEqual(250);
  });

  test('every 0.1 in step reads back as typed', () => {
    for (let tenths = 119; tenths <= 984; tenths++) {
      const typed = (tenths / 10).toFixed(1);
      const parsed = parseValue('waist', typed, 'imperial');
      expect(parsed.kind).toBe('ok');
      if (parsed.kind === 'ok') expect(formatValue('waist', parsed.value, 'imperial')).toBe(typed);
    }
  });

  test('format, input text and spoken', () => {
    expect(formatValue('waist', 91, 'metric')).toBe('91.0');
    expect(formatValue('waist', 91.44, 'metric')).toBe('91.4');
    expect(formatValue('waist', 91.44, 'imperial')).toBe('36.0');
    expect(inputText('waist', 91, 'metric')).toBe('91.0');
    expect(spokenValue('waist', 91, 'metric')).toBe('91.0 centimetres');
    expect(spokenValue('waist', 91.44, 'imperial')).toBe('36.0 inches');
  });

  test('untouched imperial edit keeps the stored cm', () => {
    expect(resolveEditedValue('waist', '36.0', 91.44, 'imperial')).toEqual({ kind: 'ok', value: 91.44 });
    expect(resolveEditedValue('waist', '36.1', 91.44, 'imperial')).toEqual({ kind: 'ok', value: 36.1 * 2.54 });
    expect(resolveEditedValue('waist', '91.0', 91.04, 'metric')).toEqual({ kind: 'ok', value: 91.04 });
    expect(resolveEditedValue('waist', '', 91, 'metric')).toEqual({ kind: 'empty' });
    expect(resolveEditedValue('waist', '99', 91, 'imperial')).toEqual({ kind: 'range' });
  });

  test('untouched imperial edit below the inward bound keeps the stored cm', () => {
    expect(resolveEditedValue('waist', '11.8', 30, 'imperial')).toEqual({ kind: 'ok', value: 30 });
    expect(resolveEditedValue('waist', '11.8', 31, 'imperial')).toEqual({ kind: 'range' });
  });
});

describe('steps', () => {
  test('digits only, whole numbers', () => {
    expect(parseValue('steps', '8000', 'metric')).toEqual({ kind: 'ok', value: 8000 });
    expect(parseValue('steps', ' 8000 ', 'metric')).toEqual({ kind: 'ok', value: 8000 });
    expect(parseValue('steps', '0', 'metric')).toEqual({ kind: 'ok', value: 0 });
    expect(parseValue('steps', '', 'metric')).toEqual({ kind: 'empty' });
  });

  test.each(['8000.5', '8,000', '8000,5', '-5', '1e3', 'abc', '8 000', '.5'])('rejects %p as nan', (text) => {
    expect(parseValue('steps', text, 'metric')).toEqual({ kind: 'nan' });
  });

  test('range edges', () => {
    expect(parseValue('steps', '100000', 'metric')).toEqual({ kind: 'ok', value: 100000 });
    expect(parseValue('steps', '100001', 'metric')).toEqual({ kind: 'range' });
    expect(parseValue('steps', '99999999999999999999', 'metric')).toEqual({ kind: 'range' });
  });

  test('imperial makes no difference', () => {
    expect(parseValue('steps', '8000', 'imperial')).toEqual({ kind: 'ok', value: 8000 });
    expect(formatValue('steps', 6240, 'imperial')).toBe('6,240');
  });

  test('thousands separator is fixed, not locale based', () => {
    expect(formatValue('steps', 0, 'metric')).toBe('0');
    expect(formatValue('steps', 999, 'metric')).toBe('999');
    expect(formatValue('steps', 1000, 'metric')).toBe('1,000');
    expect(formatValue('steps', 6240, 'metric')).toBe('6,240');
    expect(formatValue('steps', 100000, 'metric')).toBe('100,000');
  });

  test('input text is plain digits, spoken has the unit word', () => {
    expect(inputText('steps', 6240, 'metric')).toBe('6240');
    expect(spokenValue('steps', 6240, 'metric')).toBe('6,240 steps');
  });

  test('resolveEditedValue passes parse results through and keeps unchanged value', () => {
    expect(resolveEditedValue('steps', '6240', 6240, 'metric')).toEqual({ kind: 'ok', value: 6240 });
    expect(resolveEditedValue('steps', '6241', 6240, 'metric')).toEqual({ kind: 'ok', value: 6241 });
    expect(resolveEditedValue('steps', '6240.5', 6240, 'metric')).toEqual({ kind: 'nan' });
  });
});

describe('weight via generic helpers matches the weight helpers', () => {
  test('format, input text, spoken, resolve', () => {
    expect(formatValue('weight', 80, 'imperial')).toBe(formatKg(80, 'imperial'));
    expect(inputText('weight', 82.44, 'metric')).toBe('82.4');
    expect(spokenValue('weight', 82.4, 'metric')).toBe('82.4 kilograms');
    expect(resolveEditedValue('weight', '176.4', 80, 'imperial')).toEqual({ kind: 'ok', value: 80 });
  });
});

describe('signed steps', () => {
  test('formatSignedSteps: plus, true minus, zero, thousands', () => {
    expect(formatSignedSteps(820)).toBe('+820');
    expect(formatSignedSteps(-1204)).toBe('−1,204');
    expect(formatSignedSteps(0)).toBe('0');
    expect(formatSignedSteps(12000)).toBe('+12,000');
    expect(formatSignedSteps(-100000)).toBe('−100,000');
  });

  test('formatSignedSteps rounds first and never shows minus zero', () => {
    expect(formatSignedSteps(-0.4)).toBe('0');
    expect(formatSignedSteps(0.4)).toBe('0');
    expect(formatSignedSteps(999.6)).toBe('+1,000');
  });

  test('spokenSignedSteps: plus, minus, zero', () => {
    expect(spokenSignedSteps(820)).toBe('plus 820 steps');
    expect(spokenSignedSteps(-1204)).toBe('minus 1,204 steps');
    expect(spokenSignedSteps(0)).toBe('0 steps');
    expect(spokenSignedSteps(-0.4)).toBe('0 steps');
  });
});

describe('per-metric deltas and to-go', () => {
  test('formatDelta: weight matches formatDeltaKg', () => {
    for (const kg of [-1.04, 0.3, -0.04, 0]) {
      expect(formatDelta('weight', kg)).toBe(formatDeltaKg(kg));
      expect(formatDelta('weight', kg, 'imperial')).toBe(formatDeltaKg(kg, 'imperial'));
    }
  });
  test('formatDelta: waist in cm and in, signed, no minus zero', () => {
    expect(formatDelta('waist', -1)).toBe('−1.0');
    expect(formatDelta('waist', 0.3)).toBe('+0.3');
    expect(formatDelta('waist', -0.04)).toBe('0.0');
    expect(formatDelta('waist', -2.54, 'imperial')).toBe('−1.0');
    expect(formatDelta('waist', -0.05, 'imperial')).toBe('0.0');
  });
  test('spokenDelta', () => {
    expect(spokenDelta('weight', -1.5)).toBe(spokenDeltaKg(-1.5));
    expect(spokenDelta('waist', -1)).toBe('minus 1.0 centimetres');
    expect(spokenDelta('waist', 0.3)).toBe('plus 0.3 centimetres');
    expect(spokenDelta('waist', 2.54, 'imperial')).toBe('plus 1.0 inches');
    expect(spokenDelta('waist', 0.01)).toBe('0.0 centimetres');
  });
  test('formatToGoValue is the difference of the two shown values', () => {
    expect(formatToGoValue('waist', 91, 88)).toBe('3.0');
    expect(formatToGoValue('waist', 88.04, 91)).toBe('3.0');
    expect(formatToGoValue('waist', 91, 88, 'imperial')).toBe('1.2');
    expect(formatToGoValue('weight', 82.6, 78)).toBe('4.6');
  });
});

describe('inUnit', () => {
  test('converts weight without rounding', () => {
    expect(inUnit('weight', 0.45359237, 'imperial')).toBeCloseTo(1, 10);
    expect(inUnit('weight', 80, 'metric')).toBe(80);
  });
});
