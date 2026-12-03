import type { SQLiteDatabase } from 'expo-sqlite';
import { isMetricType, measurementError, type MetricType } from './measurements';
import { isValidSettingValue, setSetting } from './settings';

export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const WRITE_CHUNK = 200;

export type BackupSettingKey =
  | 'units'
  | 'theme'
  | 'goal_direction'
  | 'target_weight_kg'
  | 'target_waist_cm'
  | 'waist_goal_direction'
  | 'target_steps';
export type BackupMeasurement = { type: MetricType; date: string; value: number };
export type Backup = {
  version: 1;
  exportedAt: string;
  measurements: BackupMeasurement[];
  settings: Partial<Record<BackupSettingKey, string>>;
};
export type BackupCounts = Record<MetricType, number>;
export type BackupErrorReason = 'too-big' | 'not-json' | 'not-backup' | 'newer-version' | 'invalid';

export class BackupError extends Error {
  readonly reason: BackupErrorReason;
  constructor(reason: BackupErrorReason) {
    super(`Backup rejected: ${reason}`);
    this.name = 'BackupError';
    this.reason = reason;
  }
}

const SETTING_KEYS: readonly BackupSettingKey[] = [
  'units',
  'theme',
  'goal_direction',
  'target_weight_kg',
  'target_waist_cm',
  'waist_goal_direction',
  'target_steps',
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// The weight goal is two settings that only make sense together. A waist direction needs its target,
// but a waist target alone is fine (it reads as lose).
function dropHalfGoal(settings: Partial<Record<BackupSettingKey, string>>) {
  if (settings.goal_direction === undefined || settings.target_weight_kg === undefined) {
    delete settings.goal_direction;
    delete settings.target_weight_kg;
  }
  if (settings.target_waist_cm === undefined) delete settings.waist_goal_direction;
}

export async function buildBackup(db: SQLiteDatabase, now: Date = new Date()): Promise<Backup> {
  const rows = await db.getAllAsync<{ type: MetricType; date: string; value: number }>(
    'SELECT type, date, value FROM measurements ORDER BY type ASC, date ASC'
  );
  // Rows that fail the import rules are left out, so every export can be imported again.
  const measurements = rows
    .filter((r) => measurementError(r.type, r.date, r.value) === null)
    .map((r) => ({ type: r.type, date: r.date, value: r.value }));

  const stored = await db.getAllAsync<{ key: string; value: unknown }>(
    `SELECT key, value FROM settings WHERE key IN (${SETTING_KEYS.map(() => '?').join(', ')})`,
    SETTING_KEYS as string[]
  );
  const settings: Backup['settings'] = {};
  for (const { key, value } of stored) {
    const k = key as BackupSettingKey;
    if (typeof value === 'string' && isValidSettingValue(k, value)) settings[k] = value;
  }
  dropHalfGoal(settings);

  return { version: BACKUP_VERSION, exportedAt: now.toISOString(), measurements, settings };
}

export function countByType(backup: Backup): BackupCounts {
  const counts: BackupCounts = { weight: 0, waist: 0, steps: 0 };
  for (const m of backup.measurements) counts[m.type] += 1;
  return counts;
}

// Builds a fresh object from checked fields only; the parsed object is never returned or merged.
export function parseBackup(text: string): Backup {
  if (text.length > MAX_BACKUP_BYTES) throw new BackupError('too-big');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('not-json');
  }
  if (!isRecord(raw)) throw new BackupError('not-backup');
  const { version, exportedAt, measurements, settings } = raw;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) throw new BackupError('not-backup');
  if (version > BACKUP_VERSION) throw new BackupError('newer-version');
  if (typeof exportedAt !== 'string' || Number.isNaN(Date.parse(exportedAt))) throw new BackupError('not-backup');
  if (!Array.isArray(measurements) || !isRecord(settings)) throw new BackupError('not-backup');

  const seen = new Set<string>();
  const cleanMeasurements: BackupMeasurement[] = [];
  for (const m of measurements) {
    if (!isRecord(m)) throw new BackupError('invalid');
    const { type, date, value } = m;
    if (!isMetricType(type) || typeof date !== 'string' || typeof value !== 'number') throw new BackupError('invalid');
    if (measurementError(type, date, value) !== null) throw new BackupError('invalid');
    const id = `${type}|${date}`;
    if (seen.has(id)) throw new BackupError('invalid');
    seen.add(id);
    cleanMeasurements.push({ type, date, value });
  }

  const cleanSettings: Backup['settings'] = {};
  for (const key of SETTING_KEYS) {
    if (!Object.hasOwn(settings, key)) continue;
    const value = settings[key];
    if (typeof value !== 'string' || !isValidSettingValue(key, value)) throw new BackupError('invalid');
    cleanSettings[key] = value;
  }
  if ((cleanSettings.goal_direction === undefined) !== (cleanSettings.target_weight_kg === undefined)) {
    throw new BackupError('invalid');
  }
  if (cleanSettings.waist_goal_direction !== undefined && cleanSettings.target_waist_cm === undefined) {
    throw new BackupError('invalid');
  }

  return { version: BACKUP_VERSION, exportedAt, measurements: cleanMeasurements, settings: cleanSettings };
}

export async function previewImport(
  db: SQLiteDatabase,
  backup: Backup
): Promise<{ exportedAt: string; counts: BackupCounts; replaced: number }> {
  const existing = await db.getAllAsync<{ type: string; date: string }>('SELECT type, date FROM measurements');
  const have = new Set(existing.map((r) => `${r.type}|${r.date}`));
  const replaced = backup.measurements.filter((m) => have.has(`${m.type}|${m.date}`)).length;
  return { exportedAt: backup.exportedAt, counts: countByType(backup), replaced };
}

// One transaction: a failure part-way rolls everything back. backup_folder_uri is never touched.
export async function applyBackup(db: SQLiteDatabase, backup: Backup): Promise<void> {
  await db.withTransactionAsync(async () => {
    // Validate every row before any SQL, then write in multi-row chunks (4 params per row stays under SQLite's 999 limit).
    for (const m of backup.measurements) {
      const error = measurementError(m.type, m.date, m.value);
      if (error) throw new RangeError(error);
    }
    const createdAt = new Date().toISOString();
    for (let i = 0; i < backup.measurements.length; i += WRITE_CHUNK) {
      const chunk = backup.measurements.slice(i, i + WRITE_CHUNK);
      await db.runAsync(
        `INSERT INTO measurements (type, date, value, created_at) VALUES ${chunk.map(() => '(?, ?, ?, ?)').join(', ')}
         ON CONFLICT(type, date) DO UPDATE SET value = excluded.value, created_at = excluded.created_at`,
        chunk.flatMap((m) => [m.type, m.date, m.value, createdAt])
      );
    }
    const missing: string[] = [];
    for (const key of SETTING_KEYS) {
      const value = backup.settings[key];
      if (value === undefined) {
        missing.push(key);
      } else {
        await setSetting(db, key, value);
      }
    }
    if (missing.length > 0) {
      await db.runAsync(`DELETE FROM settings WHERE key IN (${missing.map(() => '?').join(', ')})`, missing);
    }
  });
}

export const backupFileName = (today: string) => `tracker-backup-${today}.json`;
