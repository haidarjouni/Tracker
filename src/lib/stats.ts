import { addDays } from './dates';
import { isReached, type Goal } from './goal';
import { formatToGo, round1, type Units } from './units';

export type Entry = { date: string; value: number };
export type ChangeStat = { value: number | null; toward: boolean; subLabel: 'Steady' | 'away from goal' | null };
export type ToTarget =
  | { kind: 'noGoal' }
  | { kind: 'noData' }
  | { kind: 'reached' }
  | { kind: 'distance'; value: number };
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

// Returns the unrounded change (display rounds once, in the display unit); colouring decides on the value rounded to 0.1 kg.
function changeStat(raw: number | null, goal: Goal | null): ChangeStat {
  if (raw === null) return { value: null, toward: false, subLabel: null };
  const value = raw;
  if (!goal) return { value, toward: false, subLabel: null };
  const shown = round1(raw);
  const { direction } = goal;
  const toward =
    direction === 'lose' ? shown < 0 : direction === 'gain' ? shown > 0 : Math.abs(shown) <= STEADY_KG;
  const subLabel = toward ? (direction === 'maintain' ? 'Steady' : null) : 'away from goal';
  return { value, toward, subLabel };
}

export function weightStats(entries: Entry[], today: string, goal: Goal | null, units: Units = 'metric'): WeightStats {
  const avg7 = windowMean(entries, addDays(today, -6), today);
  const lastWeek = windowMean(entries, addDays(today, -13), addDays(today, -7));
  const fourWeeks = windowMean(entries, addDays(today, -27), addDays(today, -21));

  // Changes need a current average; both are null when the last 7 days are empty.
  const vsLastWeek = changeStat(avg7 !== null && lastWeek !== null ? avg7 - lastWeek : null, goal);
  const rate4w = changeStat(avg7 !== null && fourWeeks !== null ? (avg7 - fourWeeks) / 3 : null, goal);

  let toTarget: ToTarget;
  let avg7Toward = false;
  if (!goal) toTarget = { kind: 'noGoal' };
  else if (avg7 === null) toTarget = { kind: 'noData' };
  // A shown to-go of 0.0 also counts as reached, so the card never reads "0.0 to go".
  else if (isReached(goal.direction, avg7, goal.targetKg) || formatToGo(avg7, goal.targetKg, units) === '0.0') {
    toTarget = { kind: 'reached' };
    avg7Toward = true;
  } else toTarget = { kind: 'distance', value: Math.abs(avg7 - goal.targetKg) };

  return { avg7, avg7Toward, vsLastWeek, rate4w, toTarget };
}

export type StepsStats = { avg7: number | null; avg7Hit: boolean; vsLastWeek: number | null; goalHit: number };

// Whole-step mean of logged days; null when none are logged.
function wholeMean(entries: Entry[], start: string, end: string): number | null {
  const mean = windowMean(entries, start, end);
  return mean === null ? null : Math.round(mean);
}

// Unlogged days are skipped in the averages and count as not hit in goalHit.
export function stepsStats(entries: Entry[], today: string, target: number): StepsStats {
  const start = addDays(today, -6);
  const avg7 = wholeMean(entries, start, today);
  const lastWeek = wholeMean(entries, addDays(today, -13), addDays(today, -7));
  const goalHit = entries.filter((e) => start <= e.date && e.date <= today && e.value >= target).length;
  return {
    avg7,
    avg7Hit: avg7 !== null && avg7 >= target,
    vsLastWeek: avg7 !== null && lastWeek !== null ? avg7 - lastWeek : null,
    goalHit,
  };
}
