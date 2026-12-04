import type { MetricType } from '@/db/measurements';

export type Units = 'metric' | 'imperial';
type Bounds = { min: number; max: number };

export const WEIGHT_UNIT = 'kg';
export const WEIGHT_UNIT_SPOKEN = 'kilograms';
export const WEIGHT_MIN = 20;
export const WEIGHT_MAX = 400;

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

// Metric value per one imperial unit (steps have none).
const PER_IMPERIAL = { weight: KG_PER_LB, waist: CM_PER_IN };

// Imperial bounds are the metric range converted and rounded inward, so any accepted value stays inside it.
const BOUNDS: Record<MetricType, { metric: Bounds; imperial: Bounds }> = {
  weight: { metric: { min: WEIGHT_MIN, max: WEIGHT_MAX }, imperial: { min: 44.1, max: 881.8 } },
  waist: { metric: { min: 30, max: 250 }, imperial: { min: 11.9, max: 98.4 } },
  steps: { metric: { min: 0, max: 100000 }, imperial: { min: 0, max: 100000 } },
};

const UNIT = {
  weight: { metric: 'kg', imperial: 'lb' },
  waist: { metric: 'cm', imperial: 'in' },
  steps: { metric: 'steps', imperial: 'steps' },
} as const;

const SPOKEN = {
  weight: { metric: 'kilograms', imperial: 'pounds' },
  waist: { metric: 'centimetres', imperial: 'inches' },
  steps: { metric: 'steps', imperial: 'steps' },
} as const;

export function unitOf(type: MetricType, units: Units) {
  return UNIT[type][units];
}

export function unitSpoken(type: MetricType, units: Units) {
  return SPOKEN[type][units];
}

export function valueBounds(type: MetricType, units: Units): Bounds {
  return BOUNDS[type][units];
}

export function weightUnit(units: Units): 'kg' | 'lb' {
  return units === 'imperial' ? 'lb' : 'kg';
}

export function weightUnitSpoken(units: Units): 'kilograms' | 'pounds' {
  return units === 'imperial' ? 'pounds' : 'kilograms';
}

export function weightBounds(units: Units): Bounds {
  return valueBounds('weight', units);
}

export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

// Metric value shown in the chosen unit (steps have no imperial form).
export const inUnit = (type: MetricType, value: number, units: Units) =>
  units === 'imperial' && type !== 'steps' ? value / PER_IMPERIAL[type] : value;

export function formatKg(kg: number, units: Units = 'metric'): string {
  return formatValue('weight', kg, units);
}

// Distance between the two numbers the screen shows, so it always equals their difference.
export function formatToGoValue(type: MetricType, current: number, target: number, units: Units = 'metric'): string {
  return Math.abs(round1(inUnit(type, current, units)) - round1(inUnit(type, target, units))).toFixed(1);
}

export function formatToGo(avgKg: number, targetKg: number, units: Units = 'metric'): string {
  return formatToGoValue('weight', avgKg, targetKg, units);
}

// Rounds first so -0.04 yields "0.0", never a minus zero.
export function formatDelta(type: MetricType, value: number, units: Units = 'metric'): string {
  const r = round1(inUnit(type, value, units));
  if (r === 0) return '0.0';
  return (r < 0 ? '−' : '+') + Math.abs(r).toFixed(1);
}

export function formatDeltaKg(kg: number, units: Units = 'metric'): string {
  return formatDelta('weight', kg, units);
}

export function spokenKg(kg: number, units: Units = 'metric'): string {
  return spokenValue('weight', kg, units);
}

export function spokenDelta(type: MetricType, value: number, units: Units = 'metric'): string {
  const r = round1(inUnit(type, value, units));
  if (r === 0) return `0.0 ${unitSpoken(type, units)}`;
  return `${r < 0 ? 'minus' : 'plus'} ${Math.abs(r).toFixed(1)} ${unitSpoken(type, units)}`;
}

export function spokenDeltaKg(kg: number, units: Units = 'metric'): string {
  return spokenDelta('weight', kg, units);
}

export type ParsedValue =
  | { kind: 'empty' }
  | { kind: 'nan' }
  | { kind: 'range' }
  | { kind: 'ok'; value: number };

// Weight and waist: range is checked after rounding to 0.1, so 19.96 is accepted as 20.
// Imperial values are not rounded after conversion: 180.0 lb must read back as 180.0 lb.
// Steps: digits only, no unit conversion.
export function parseValue(type: MetricType, text: string, units: Units = 'metric'): ParsedValue {
  const trimmed = text.trim();
  if (trimmed === '') return { kind: 'empty' };
  const { min, max } = valueBounds(type, units);
  if (type === 'steps') {
    if (!/^\d+$/.test(trimmed)) return { kind: 'nan' };
    const n = Number(trimmed);
    return n < min || n > max ? { kind: 'range' } : { kind: 'ok', value: n };
  }
  const normalised = trimmed.replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(normalised)) return { kind: 'nan' };
  const shown = round1(Number(normalised));
  if (shown < min || shown > max) return { kind: 'range' };
  return { kind: 'ok', value: units === 'imperial' ? shown * PER_IMPERIAL[type] : shown };
}

// For edits: an untouched prefilled value returns the stored value, so an imperial round trip never drifts it.
export function resolveEditedValue(
  type: MetricType,
  text: string,
  original: number,
  units: Units = 'metric',
): ParsedValue {
  // Checked before parsing: a stored value just outside the inward-rounded imperial bound prefills as out of range.
  if (text.trim() === inputText(type, original, units)) return { kind: 'ok', value: original };
  const parsed = parseValue(type, text, units);
  if (parsed.kind === 'ok' && formatValue(type, parsed.value, units) === formatValue(type, original, units)) {
    return { kind: 'ok', value: original };
  }
  return parsed;
}

// "82.4" / "91.0" / "6,240" (fixed comma separator, not the device locale).
export function formatValue(type: MetricType, value: number, units: Units = 'metric'): string {
  if (type === 'steps') return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const shown = units === 'imperial' ? value / PER_IMPERIAL[type] : value;
  return round1(shown).toFixed(1);
}

// Edit prefill: same as formatValue but steps without a separator.
export function inputText(type: MetricType, value: number, units: Units = 'metric'): string {
  return type === 'steps' ? String(Math.round(value)) : formatValue(type, value, units);
}

export function spokenValue(type: MetricType, value: number, units: Units = 'metric'): string {
  return `${formatValue(type, value, units)} ${unitSpoken(type, units)}`;
}

// Whole steps with a true minus sign: "+820", "−1,204", "0" (rounds first, so no minus zero).
export function formatSignedSteps(n: number): string {
  const r = Math.round(n);
  if (r === 0) return '0';
  return (r < 0 ? '−' : '+') + formatValue('steps', Math.abs(r));
}

export function spokenSignedSteps(n: number): string {
  const r = Math.round(n);
  if (r === 0) return spokenValue('steps', 0);
  return `${r < 0 ? 'minus' : 'plus'} ${spokenValue('steps', Math.abs(r))}`;
}

export type ParsedWeight =
  | { kind: 'empty' }
  | { kind: 'nan' }
  | { kind: 'range' }
  | { kind: 'ok'; kg: number };

const toWeight = (p: ParsedValue): ParsedWeight => (p.kind === 'ok' ? { kind: 'ok', kg: p.value } : p);

export function parseWeight(text: string, units: Units = 'metric'): ParsedWeight {
  return toWeight(parseValue('weight', text, units));
}

export function resolveEditedKg(text: string, originalKg: number, units: Units = 'metric'): ParsedWeight {
  return toWeight(resolveEditedValue('weight', text, originalKg, units));
}
