import { addDays } from './dates';
import { isReached, type Goal } from './goal';
import { round1 } from './units';

export type Entry = { date: string; value: number };
export type ChangeStat = { value: number | null; toward: boolean; subLabel: 'Steady' | 'away from goal' | null };
export type ToTarget =
  | { kind: 'noGoal' }
  | { kind: 'noData' }
  | { kind: 'reached' }
  | { kind: 'distance'; kg: number };
export type WeightStats = {
  avg7: number | null;
  avg7Toward: boolean;
  vsLastWeek: ChangeStat;
  rate4w: ChangeStat;
  toTarget: ToTarget;
};

const STEADY_KG = 0.5;

// Mean of entries dated within [start, end]; null when none exist.
function windowMean(entries: Entry[], start: string, end: string): number | null {
  const inWindow = entries.filter((e) => start <= e.date && e.date <= end);
  if (inWindow.length === 0) return null;
  return inWindow.reduce((sum, e) => sum + e.value, 0) / inWindow.length;
}

function changeStat(raw: number | null, goal: Goal | null): ChangeStat {
  if (raw === null) return { value: null, toward: false, subLabel: null };
  const value = round1(raw);
  if (!goal) return { value, toward: false, subLabel: null };
  const { direction } = goal;
  const toward =
    direction === 'lose' ? value < 0 : direction === 'gain' ? value > 0 : Math.abs(value) <= STEADY_KG;
  const subLabel = toward ? (direction === 'maintain' ? 'Steady' : null) : 'away from goal';
  return { value, toward, subLabel };
}

export function weightStats(entries: Entry[], today: string, goal: Goal | null): WeightStats {
  const avg7Raw = windowMean(entries, addDays(today, -6), today);
  const lastWeek = windowMean(entries, addDays(today, -13), addDays(today, -7));
  const fourWeeks = windowMean(entries, addDays(today, -27), addDays(today, -21));

  const avg7 = avg7Raw === null ? null : round1(avg7Raw);
  // Changes need a current average; both are null when the last 7 days are empty.
  const vsLastWeek = changeStat(avg7Raw !== null && lastWeek !== null ? avg7Raw - lastWeek : null, goal);
  const rate4w = changeStat(avg7Raw !== null && fourWeeks !== null ? (avg7Raw - fourWeeks) / 3 : null, goal);

  let toTarget: ToTarget;
  let avg7Toward = false;
  if (!goal) toTarget = { kind: 'noGoal' };
  else if (avg7 === null) toTarget = { kind: 'noData' };
  else if (isReached(goal.direction, avg7, goal.targetKg)) {
    toTarget = { kind: 'reached' };
    avg7Toward = true;
  } else toTarget = { kind: 'distance', kg: round1(Math.abs(avg7 - goal.targetKg)) };

  return { avg7, avg7Toward, vsLastWeek, rate4w, toTarget };
}
