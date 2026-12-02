export type Units = 'metric' | 'imperial';

export const WEIGHT_UNIT = 'kg';
export const WEIGHT_UNIT_SPOKEN = 'kilograms';
export const WEIGHT_MIN = 20;
export const WEIGHT_MAX = 400;

const KG_PER_LB = 0.45359237;
// Metric range converted to lb and rounded inward, so any accepted lb value stays inside 20-400 kg.
const LB_MIN = 44.1;
const LB_MAX = 881.8;

export function weightUnit(units: Units): 'kg' | 'lb' {
  return units === 'imperial' ? 'lb' : 'kg';
}

export function weightUnitSpoken(units: Units): 'kilograms' | 'pounds' {
  return units === 'imperial' ? 'pounds' : 'kilograms';
}

export function weightBounds(units: Units): { min: number; max: number } {
  return units === 'imperial' ? { min: LB_MIN, max: LB_MAX } : { min: WEIGHT_MIN, max: WEIGHT_MAX };
}

export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

const inUnit = (kg: number, units: Units) => (units === 'imperial' ? kg / KG_PER_LB : kg);

export function formatKg(kg: number, units: Units = 'metric'): string {
  return round1(inUnit(kg, units)).toFixed(1);
}

// Distance between the two numbers the screen shows, so it always equals their difference.
export function formatToGo(avgKg: number, targetKg: number, units: Units = 'metric'): string {
  return Math.abs(round1(inUnit(avgKg, units)) - round1(inUnit(targetKg, units))).toFixed(1);
}

// Rounds first so -0.04 yields "0.0", never a minus zero.
export function formatDeltaKg(kg: number, units: Units = 'metric'): string {
  const r = round1(inUnit(kg, units));
  if (r === 0) return '0.0';
  return (r < 0 ? '−' : '+') + Math.abs(r).toFixed(1);
}

export function spokenKg(kg: number, units: Units = 'metric'): string {
  return `${formatKg(kg, units)} ${weightUnitSpoken(units)}`;
}

export function spokenDeltaKg(kg: number, units: Units = 'metric'): string {
  const r = round1(inUnit(kg, units));
  if (r === 0) return `0.0 ${weightUnitSpoken(units)}`;
  return `${r < 0 ? 'minus' : 'plus'} ${Math.abs(r).toFixed(1)} ${weightUnitSpoken(units)}`;
}

export type ParsedWeight =
  | { kind: 'empty' }
  | { kind: 'nan' }
  | { kind: 'range' }
  | { kind: 'ok'; kg: number };

// Range is checked after rounding, so 19.96 is accepted as 20.
// Imperial kg is not rounded: 180.0 lb must read back as 180.0 lb.
export function parseWeight(text: string, units: Units = 'metric'): ParsedWeight {
  const trimmed = text.trim();
  if (trimmed === '') return { kind: 'empty' };
  const normalised = trimmed.replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(normalised)) return { kind: 'nan' };
  const shown = round1(Number(normalised));
  const { min, max } = weightBounds(units);
  if (shown < min || shown > max) return { kind: 'range' };
  return { kind: 'ok', kg: units === 'imperial' ? shown * KG_PER_LB : shown };
}

// For edits: an untouched prefilled value returns the stored kg, so a lb round trip never drifts it.
export function resolveEditedKg(text: string, originalKg: number, units: Units = 'metric'): ParsedWeight {
  const parsed = parseWeight(text, units);
  if (parsed.kind === 'ok' && formatKg(parsed.kg, units) === formatKg(originalKg, units)) {
    return { kind: 'ok', kg: originalKg };
  }
  return parsed;
}
