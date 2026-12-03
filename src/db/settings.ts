import type { SQLiteDatabase } from 'expo-sqlite';
import type { Goal, GoalDirection, WaistDirection, WaistGoal } from '@/lib/goal';
import type { Units } from '@/lib/units';

export type SettingKey =
  | 'units'
  | 'theme'
  | 'goal_direction'
  | 'target_weight_kg'
  | 'target_waist_cm'
  | 'waist_goal_direction'
  | 'target_steps'
  | 'backup_folder_uri';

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

export const DEFAULT_TARGET_STEPS = 10000;
const isTargetSteps = (n: number) => Number.isInteger(n) && n >= 1 && n <= 100000;
const isTargetWaistCm = (cm: number) => Number.isFinite(cm) && cm >= 30 && cm <= 250;
const isWaistDirection = (value: string): value is WaistDirection => value === 'lose' || value === 'maintain';

// An invalid or missing stored value falls back: 10,000 steps.
export async function getTargets(db: SQLiteDatabase): Promise<{ targetSteps: number }> {
  const steps = await getSetting(db, 'target_steps');
  const targetSteps = steps !== null && isTargetSteps(Number(steps)) ? Number(steps) : DEFAULT_TARGET_STEPS;
  return { targetSteps };
}

export async function saveTargetSteps(db: SQLiteDatabase, n: number): Promise<void> {
  if (!isTargetSteps(n)) throw new RangeError('target steps must be a whole number between 1 and 100,000');
  await setSetting(db, 'target_steps', String(n));
}

// A target without a valid direction (data from before the direction existed) reads as lose.
export async function getWaistGoal(db: SQLiteDatabase): Promise<WaistGoal | null> {
  const target = await getSetting(db, 'target_waist_cm');
  if (target === null || !isTargetWaistCm(Number(target))) return null;
  const direction = await getSetting(db, 'waist_goal_direction');
  return { direction: direction !== null && isWaistDirection(direction) ? direction : 'lose', targetCm: Number(target) };
}

export async function saveWaistGoal(db: SQLiteDatabase, goal: WaistGoal): Promise<void> {
  if (!isWaistDirection(goal.direction)) throw new RangeError(`Unknown waist goal direction: ${goal.direction}`);
  if (!isTargetWaistCm(goal.targetCm)) throw new RangeError('target waist must be between 30 and 250 cm');
  await db.withTransactionAsync(async () => {
    await setSetting(db, 'waist_goal_direction', goal.direction);
    await setSetting(db, 'target_waist_cm', String(goal.targetCm));
  });
}

export async function clearWaistGoal(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM settings WHERE key IN (?, ?)', ['waist_goal_direction', 'target_waist_cm']);
  });
}

// Same rules the getters and savers above use; backup export and import reuse them.
// Number keys must also be canonical text (what String(n) writes), so " 78" or "1e2" never get stored.
const isCanonical = (value: string) => String(Number(value)) === value;
export function isValidSettingValue(key: Exclude<SettingKey, 'backup_folder_uri'>, value: string): boolean {
  switch (key) {
    case 'units':
      return isUnits(value);
    case 'theme':
      return isTheme(value);
    case 'goal_direction':
      return isDirection(value);
    case 'target_weight_kg':
      return isCanonical(value) && isTargetKg(Number(value));
    case 'waist_goal_direction':
      return isWaistDirection(value);
    case 'target_waist_cm':
      return isCanonical(value) && isTargetWaistCm(Number(value));
    case 'target_steps':
      return isCanonical(value) && isTargetSteps(Number(value));
  }
}

export const getBackupFolder = (db: SQLiteDatabase) => getSetting(db, 'backup_folder_uri');
export const setBackupFolder = (db: SQLiteDatabase, uri: string) => setSetting(db, 'backup_folder_uri', uri);
