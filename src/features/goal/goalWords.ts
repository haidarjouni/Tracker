import type { Goal, WaistGoal } from '@/lib/goal';
import { formatValue, unitOf, unitSpoken, type Units } from '@/lib/units';

// "lose to 172.0 lb" / "maintain 80.0 kilograms" / "lose to 88.0 centimetres": the goal meta's words without "Goal:", shown or spoken.
export function goalWords(goal: Goal | WaistGoal, units: Units, spoken = false): string {
  const [type, value] = 'targetCm' in goal ? (['waist', goal.targetCm] as const) : (['weight', goal.targetKg] as const);
  const target = `${formatValue(type, value, units)} ${spoken ? unitSpoken(type, units) : unitOf(type, units)}`;
  return goal.direction === 'maintain' ? `maintain ${target}` : `${goal.direction} to ${target}`;
}
