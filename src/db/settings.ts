import type { SQLiteDatabase } from 'expo-sqlite';
import type { Goal, GoalDirection } from '@/lib/goal';
import type { Units } from '@/lib/units';

export type SettingKey =
  | 'units'
  | 'theme'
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

export type ThemePreference = 'system' | 'light' | 'dark';

const isTheme = (value: unknown): value is ThemePreference =>
  value === 'system' || value === 'light' || value === 'dark';
const isUnits = (value: unknown): value is Units => value === 'metric' || value === 'imperial';

export async function getTheme(db: SQLiteDatabase): Promise<ThemePreference> {
  const value = await getSetting(db, 'theme');
  return isTheme(value) ? value : 'system';
}

export async function setTheme(db: SQLiteDatabase, value: ThemePreference): Promise<void> {
  if (!isTheme(value)) throw new RangeError(`Unknown theme: ${value}`);
  await setSetting(db, 'theme', value);
}

export async function getUnits(db: SQLiteDatabase): Promise<Units> {
  const value = await getSetting(db, 'units');
  return isUnits(value) ? value : 'metric';
}

export async function setUnits(db: SQLiteDatabase, value: Units): Promise<void> {
  if (!isUnits(value)) throw new RangeError(`Unknown units: ${value}`);
  await setSetting(db, 'units', value);
}

// One call for start-up, before the splash hides.
export async function loadPreferences(db: SQLiteDatabase): Promise<{ theme: ThemePreference; units: Units }> {
  const [theme, units] = await Promise.all([getTheme(db), getUnits(db)]);
  return { theme, units };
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
