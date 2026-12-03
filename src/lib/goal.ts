import { formatKg, formatToGo, formatToGoValue, formatValue, round1, unitOf, weightUnit, type Units } from './units';

export type GoalDirection = 'lose' | 'gain' | 'maintain';
export type Goal = { direction: GoalDirection; targetKg: number };

export const MAINTAIN_TOLERANCE_KG = 1.0;

// Compares on values rounded to 0.1, the way the screen shows them.
export function isReached(direction: GoalDirection, avgKg: number, targetKg: number): boolean {
  const avg = round1(avgKg);
  const target = round1(targetKg);
  if (direction === 'lose') return avg <= target;
  if (direction === 'gain') return avg >= target;
  return round1(Math.abs(avg - target)) <= MAINTAIN_TOLERANCE_KG;
}

export function goalPreview(
  direction: GoalDirection | null,
  targetKg: number | null,
  avgKg: number | null,
  units: Units = 'metric',
  hasWeight: boolean = avgKg !== null,
): string {
  const u = weightUnit(units);
  const choose = 'Choose lose, gain or maintain.';
  // No weight logged at all (goal sheet opened from Settings): the average cannot be quoted.
  // Weight logged but none in the last 7 days keeps the Phase 1 copy.
  const context = avgKg === null ? (hasWeight ? choose : 'No weight logged yet.') : `Your 7-day average is ${formatKg(avgKg, units)} ${u}.`;
  if (direction === null) return targetKg === null ? context : choose;
  if (targetKg === null) return avgKg === null && hasWeight ? '' : context;
  if (avgKg === null) {
    if (hasWeight) return '';
    return direction === 'maintain'
      ? `Within ${formatKg(MAINTAIN_TOLERANCE_KG, units)} ${u} of ${formatKg(targetKg, units)} ${u} counts as on target.`
      : 'Log a weight to see how far you have to go.';
  }
  const avg = formatKg(avgKg, units);
  if (isReached(direction, avgKg, targetKg) || formatToGo(avgKg, targetKg, units) === '0.0') {
    return direction === 'maintain'
      ? `Your 7-day average of ${avg} ${u} is already on target.`
      : `Your 7-day average of ${avg} ${u} already meets this goal.`;
  }
  if (direction === 'maintain') {
    return `Within ${formatKg(MAINTAIN_TOLERANCE_KG, units)} ${u} of ${formatKg(targetKg, units)} ${u} counts as on target.`;
  }
  return `${formatToGo(avgKg, targetKg, units)} ${u} to go from your 7-day average of ${avg} ${u}.`;
}

export function goalMeta(goal: Goal, units: Units = 'metric'): string {
  const target = `${formatKg(goal.targetKg, units)} ${weightUnit(units)}`;
  return goal.direction === 'maintain' ? `Goal: maintain ${target}` : `Goal: ${goal.direction} to ${target}`;
}

export type WaistDirection = 'lose' | 'maintain';
export type WaistGoal = { direction: WaistDirection; targetCm: number };

export const MAINTAIN_TOLERANCE_CM = 1.0;

// Compares on values rounded to 0.1 in stored cm, like isReached.
export function isWaistReached(direction: WaistDirection, latestCm: number, targetCm: number): boolean {
  const latest = round1(latestCm);
  const target = round1(targetCm);
  if (direction === 'lose') return latest <= target;
  return round1(Math.abs(latest - target)) <= MAINTAIN_TOLERANCE_CM;
}

export function waistGoalPreview(
  direction: WaistDirection | null,
  targetCm: number | null,
  latestCm: number | null,
  units: Units = 'metric',
): string {
  const u = unitOf('waist', units);
  const fmt = (cm: number) => formatValue('waist', cm, units);
  const context = latestCm === null ? 'No waist logged yet.' : `Your latest waist is ${fmt(latestCm)} ${u}.`;
  if (direction === null) return targetCm === null ? context : 'Choose lose or maintain.';
  if (targetCm === null) return context;
  const tolerance = `Within ${fmt(MAINTAIN_TOLERANCE_CM)} ${u} of ${fmt(targetCm)} ${u} counts as on target.`;
  if (latestCm === null) return direction === 'maintain' ? tolerance : 'Measure your waist to see how far you have to go.';
  const latest = fmt(latestCm);
  if (isWaistReached(direction, latestCm, targetCm) || formatToGoValue('waist', latestCm, targetCm, units) === '0.0') {
    return direction === 'maintain'
      ? `Your latest waist of ${latest} ${u} is already on target.`
      : `Your latest waist of ${latest} ${u} already meets this goal.`;
  }
  if (direction === 'maintain') return tolerance;
  return `${formatToGoValue('waist', latestCm, targetCm, units)} ${u} to go from your latest waist of ${latest} ${u}.`;
}

export function waistGoalMeta(goal: WaistGoal, units: Units = 'metric'): string {
  const target = `${formatValue('waist', goal.targetCm, units)} ${unitOf('waist', units)}`;
  return goal.direction === 'maintain' ? `Goal: maintain ${target}` : `Goal: lose to ${target}`;
}
