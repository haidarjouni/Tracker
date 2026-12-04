import type { MetricType } from '@/db/measurements';
import type { Entry } from './stats';

export type DashboardEvent =
  | { kind: 'save'; type: MetricType; date: string; value: number; op: 'upsert' | 'move' }
  | { kind: 'delete' | 'undo'; type: MetricType; date: string };

// What a log event moves on the Dashboard (dashboard.md P7, SP7).
// `entries`: that type's entries (date ASC) as shown when the event began; for an undo, as shown before the delete.
// cardChanged: the log card (weight) or the Steps today card (steps) switches between A and B. Waist has no card.
// lands: the weight or steps chart landing plays, only when that type's latest entry is made or changed (SP7.6, WC7.4).
export function eventMotion(entries: Entry[], today: string, event: DashboardEvent): { cardChanged: boolean; lands: boolean } {
  const { type, date } = event;
  const hasCard = type === 'weight' || type === 'steps';
  const charted = type === 'weight' || type === 'steps';
  const latest = entries.at(-1);

  if (event.kind === 'save') {
    const hadToday = hasCard && entries.some((e) => e.date === today);
    const willHaveToday = hasCard && (date === today || (event.op !== 'move' && hadToday));
    const same = entries.find((e) => e.date === date)?.value === event.value;
    const lands = charted && event.op !== 'move' && !same && (!latest || date >= latest.date);
    return { cardChanged: hadToday !== willHaveToday, lands };
  }
  return {
    cardChanged: hasCard && date === today,
    lands: event.kind === 'undo' && charted && latest?.date === date,
  };
}
