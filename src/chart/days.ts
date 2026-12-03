import type { Entry } from '@/lib/stats';
import type { Point } from './types';

const DAY_MS = 86_400_000;

// UTC arithmetic keeps calendar days intact across DST changes (same as addDays in lib/dates).
export function dayIndex(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

export function fromDayIndex(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

export const isIsoDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

// Entries with a malformed date or a non-finite value are skipped: every later step assumes finite numbers.
export function toPoints(entries: Entry[]): Point[] {
  return entries
    .filter((e) => isIsoDate(e.date) && Number.isFinite(e.value) && Number.isFinite(dayIndex(e.date)))
    .map((e) => ({ date: e.date, day: dayIndex(e.date), value: e.value }));
}
