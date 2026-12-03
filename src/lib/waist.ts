import { dayIndex } from '@/chart/days';
import { isWaistReached, type WaistGoal } from './goal';
import type { ChangeStat, Entry, ToTarget } from './stats';
import { formatToGoValue, formatValue, round1, type Units } from './units';

export type WaistStats = {
  latest: { date: string; cm: number } | null;
  vsPrevious: ChangeStat;
  toTarget: ToTarget;
};

const STEADY_CM = 0.5;
const DUE_DAYS = 7;

// Entries are date ASC. Value stays unrounded (display rounds once); colouring decides on the shown value.
function changeStat(raw: number | null, goal: WaistGoal | null, units: Units): ChangeStat {
  if (raw === null) return { value: null, toward: false, subLabel: null };
  if (!goal) return { value: raw, toward: false, subLabel: null };
  const toward =
    goal.direction === 'lose'
      ? Number(formatValue('waist', raw, units)) < 0 // shown, so -0.04 in is not "toward"
      : Math.abs(round1(raw)) <= STEADY_CM; // steady is judged in stored cm
  const subLabel = toward ? (goal.direction === 'maintain' ? 'Steady' : null) : 'away from goal';
  return { value: raw, toward, subLabel };
}

export function waistStats(entries: Entry[], goal: WaistGoal | null, units: Units): WaistStats {
  const last = entries.at(-1);
  const latest = last ? { date: last.date, cm: last.value } : null;
  const previous = entries.at(-2);
  const vsPrevious = changeStat(last && previous ? last.value - previous.value : null, goal, units);

  let toTarget: ToTarget;
  if (!goal) toTarget = { kind: 'noGoal' };
  else if (!latest) toTarget = { kind: 'noData' };
  // A shown to-go of 0.0 also counts as reached, so the card never reads "0.0 cm to go".
  else if (
    isWaistReached(goal.direction, latest.cm, goal.targetCm) ||
    formatToGoValue('waist', latest.cm, goal.targetCm, units) === '0.0'
  ) {
    toTarget = { kind: 'reached' };
  } else toTarget = { kind: 'distance', value: Math.abs(latest.cm - goal.targetCm) };

  return { latest, vsPrevious, toTarget };
}

export function waistPrompt(entries: Entry[], today: string): { kind: 'never' } | { kind: 'due'; days: number; cm: number } | null {
  const last = entries.at(-1);
  if (!last) return { kind: 'never' };
  const days = dayIndex(today) - dayIndex(last.date);
  return days >= DUE_DAYS ? { kind: 'due', days, cm: last.value } : null;
}
