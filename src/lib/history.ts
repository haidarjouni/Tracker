import type { Measurement, MetricType } from '@/db/measurements';
import { formatMonthYear, historyDaySpoken } from './dates';
import { formatValue, spokenValue, type Units } from './units';

export type HistoryFilter = 'all' | MetricType;

export type HistoryItem =
  | { kind: 'month'; key: string; label: string }
  | { kind: 'row'; key: string; entry: Measurement; goalHit: boolean };

const TYPES: MetricType[] = ['weight', 'waist', 'steps'];
const LABEL: Record<MetricType, string> = { weight: 'Weight', waist: 'Waist', steps: 'Steps' };
const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// Each per-type array is date ASC; walking all three from the end yields newest first in O(n).
// Ties on a date take the earlier type in TYPES, so a day reads weight, waist, steps.
function newestFirst(entries: Record<MetricType, Measurement[]>, types: MetricType[]): Measurement[] {
  const lists = types.map((t) => entries[t]);
  const pos = lists.map((l) => l.length - 1);
  const out: Measurement[] = [];
  for (;;) {
    let best = -1;
    for (let i = 0; i < lists.length; i++) {
      if (pos[i] < 0) continue;
      if (best < 0 || lists[i][pos[i]].date > lists[best][pos[best]].date) best = i;
    }
    if (best < 0) return out;
    out.push(lists[best][pos[best]--]);
  }
}

export function buildHistory(
  entries: Record<MetricType, Measurement[]>,
  filter: HistoryFilter,
  targetSteps: number,
  locale?: string,
): { items: HistoryItem[]; stickyIndices: number[]; rowCount: number } {
  const rows = newestFirst(entries, filter === 'all' ? TYPES : [filter]);
  const items: HistoryItem[] = [];
  const stickyIndices: number[] = [];
  let month = '';
  for (const entry of rows) {
    const m = entry.date.slice(0, 7);
    if (m !== month) {
      month = m;
      stickyIndices.push(items.length);
      items.push({ kind: 'month', key: `m:${m}`, label: formatMonthYear(entry.date, locale) });
    }
    items.push({
      kind: 'row',
      key: `r:${entry.id}`,
      entry,
      goalHit: entry.type === 'steps' && entry.value >= targetSteps,
    });
  }
  return { items, stickyIndices, rowCount: rows.length };
}

export function filterAnnouncement(filter: HistoryFilter, count: number): string {
  const what = filter === 'all' ? 'all entries' : `${filter} entries`;
  return `Showing ${what}, ${grouped(count)} ${count === 1 ? 'entry' : 'entries'}`;
}

export function rowA11yLabel(
  entry: Measurement,
  goalHit: boolean,
  units: Units,
  today: string,
  locale?: string,
): string {
  // Steps carry no unit word: the label already says Steps.
  const value = entry.type === 'steps' ? formatValue('steps', entry.value) : spokenValue(entry.type, entry.value, units);
  const goal = goalHit ? ', goal hit' : '';
  return `${LABEL[entry.type]}, ${value}${goal}, ${historyDaySpoken(entry.date, today, locale)}.`;
}
