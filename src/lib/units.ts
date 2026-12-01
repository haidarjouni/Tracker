export const WEIGHT_UNIT = 'kg';
export const WEIGHT_UNIT_SPOKEN = 'kilograms';
export const WEIGHT_MIN = 20;
export const WEIGHT_MAX = 400;

export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

export function formatKg(kg: number): string {
  return round1(kg).toFixed(1);
}

// Rounds first so -0.04 yields "0.0", never a minus zero.
export function formatDeltaKg(kg: number): string {
  const r = round1(kg);
  if (r === 0) return '0.0';
  return (r < 0 ? '−' : '+') + Math.abs(r).toFixed(1);
}

export function spokenKg(kg: number): string {
  return `${formatKg(kg)} ${WEIGHT_UNIT_SPOKEN}`;
}

export function spokenDeltaKg(kg: number): string {
  const r = round1(kg);
  if (r === 0) return `0.0 ${WEIGHT_UNIT_SPOKEN}`;
  return `${r < 0 ? 'minus' : 'plus'} ${Math.abs(r).toFixed(1)} ${WEIGHT_UNIT_SPOKEN}`;
}

export type ParsedWeight =
  | { kind: 'empty' }
  | { kind: 'nan' }
  | { kind: 'range' }
  | { kind: 'ok'; kg: number };

// Range is checked after rounding, so 19.96 is accepted as 20.
export function parseWeight(text: string): ParsedWeight {
  const trimmed = text.trim();
  if (trimmed === '') return { kind: 'empty' };
  const normalised = trimmed.replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(normalised)) return { kind: 'nan' };
  const kg = round1(Number(normalised));
  if (kg < WEIGHT_MIN || kg > WEIGHT_MAX) return { kind: 'range' };
  return { kind: 'ok', kg };
}
