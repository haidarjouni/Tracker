import type { SQLiteDatabase } from 'expo-sqlite';
import type { Goal, GoalDirection } from '@/lib/goal';

export type SettingKey =
  | 'units'
  | 'goal_direction'
  | 'target_weight_kg'
  | 'target_waist_cm'
  | 'target_steps';

export async function getSetting(db: SQLiteDatabase, key: SettingKey): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [
    key,
  ]);
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: SettingKey, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

const isDirection = (value: string): value is GoalDirection =>
  value === 'lose' || value === 'gain' || value === 'maintain';
const isTargetKg = (kg: number) => Number.isFinite(kg) && kg >= 20 && kg <= 400;

export async function getGoal(db: SQLiteDatabase): Promise<Goal | null> {
  const direction = await getSetting(db, 'goal_direction');
  const target = await getSetting(db, 'target_weight_kg');
  if (direction === null || target === null || !isDirection(direction)) return null;
  const targetKg = Number(target);
  return isTargetKg(targetKg) ? { direction, targetKg } : null;
}

export async function saveGoal(db: SQLiteDatabase, goal: Goal): Promise<void> {
  if (!isDirection(goal.direction)) throw new RangeError(`Unknown goal direction: ${goal.direction}`);
  if (!isTargetKg(goal.targetKg)) throw new RangeError('target weight must be between 20 and 400 kg');
  await db.withTransactionAsync(async () => {
    await setSetting(db, 'goal_direction', goal.direction);
    await setSetting(db, 'target_weight_kg', String(goal.targetKg));
  });
}

export async function clearGoal(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM settings WHERE key IN (?, ?)', ['goal_direction', 'target_weight_kg']);
  });
}
