import { formatKg, round1 } from './units';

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
): string {
  const choose = 'Choose lose, gain or maintain.';
  if (direction === null) {
    return targetKg === null && avgKg !== null ? `Your 7-day average is ${formatKg(avgKg)} kg.` : choose;
  }
  if (avgKg === null) return '';
  const avg = formatKg(avgKg);
  if (targetKg === null) return `Your 7-day average is ${avg} kg.`;
  if (isReached(direction, avgKg, targetKg)) {
    return direction === 'maintain'
      ? `Your 7-day average of ${avg} kg is already on target.`
      : `Your 7-day average of ${avg} kg already meets this goal.`;
  }
  if (direction === 'maintain') {
    return `Within ${formatKg(MAINTAIN_TOLERANCE_KG)} kg of ${formatKg(targetKg)} kg counts as on target.`;
  }
  return `${formatKg(Math.abs(round1(avgKg) - targetKg))} kg to go from your 7-day average of ${avg} kg.`;
}

export function goalMeta(goal: Goal): string {
  const target = `${formatKg(goal.targetKg)} kg`;
  return goal.direction === 'maintain' ? `Goal: maintain ${target}` : `Goal: ${goal.direction} to ${target}`;
}
