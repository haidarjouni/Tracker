import type { Goal } from '@/lib/goal';
import { formatKg, weightUnit, weightUnitSpoken, type Units } from '@/lib/units';

// "lose to 172.0 lb" / "maintain 80.0 kilograms": the goal meta's words without "Goal:", shown or spoken.
export function goalWords(goal: Goal, units: Units, spoken = false): string {
  const target = `${formatKg(goal.targetKg, units)} ${spoken ? weightUnitSpoken(units) : weightUnit(units)}`;
  return goal.direction === 'maintain' ? `maintain ${target}` : `${goal.direction} to ${target}`;
}
