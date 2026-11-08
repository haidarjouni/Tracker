import type { SQLiteDatabase } from 'expo-sqlite';

import { databaseWrite } from '@/db/writes';
import { isEmptyRecord, localDate, validDate } from './model';
import type { BodyRecord, UnitSystem } from './types';

const columns = 'date, weight_kg AS weightKg, waist_cm AS waistCm, steps';

export function getBodyRecord(db: SQLiteDatabase, date: string) {
  return db.getFirstAsync<BodyRecord>(
    `SELECT ${columns} FROM body_records WHERE date = ?`,
    date,
  );
}

export function getBodyRange(db: SQLiteDatabase, from: string, to: string) {
  return db.getAllAsync<BodyRecord>(
    `SELECT ${columns} FROM body_records WHERE date >= ? AND date <= ? ORDER BY date DESC`,
    from,
    to,
  );
}

export async function getEarliestBodyDate(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ date: string | null }>(
    'SELECT MIN(date) AS date FROM body_records',
  );
  return row?.date ?? null;
}

export async function saveBodyRecord(db: SQLiteDatabase, record: BodyRecord) {
  if (!validDate(record.date) || record.date > localDate())
    throw new Error('Choose today or a past date.');
  for (const value of [record.weightKg, record.waistCm]) {
    if (value !== null && (!Number.isFinite(value) || value <= 0))
      throw new Error('Invalid measurement.');
  }
  if (
    record.steps !== null &&
    (!Number.isSafeInteger(record.steps) || record.steps < 0)
  )
    throw new Error('Invalid step count.');
  return databaseWrite(db, async () => {
    if (isEmptyRecord(record)) {
      await db.runAsync('DELETE FROM body_records WHERE date = ?', record.date);
    } else {
      await db.runAsync(
        `INSERT INTO body_records (date, weight_kg, waist_cm, steps) VALUES (?, ?, ?, ?)
        ON CONFLICT(date) DO UPDATE SET weight_kg = excluded.weight_kg, waist_cm = excluded.waist_cm, steps = excluded.steps`,
        record.date,
        record.weightKg,
        record.waistCm,
        record.steps,
      );
    }
  });
}

export async function getUnitSystem(db: SQLiteDatabase): Promise<UnitSystem> {
  const row = await db.getFirstAsync<{ unit_system: UnitSystem }>(
    'SELECT unit_system FROM body_preferences WHERE id = 1',
  );
  return row?.unit_system ?? 'metric';
}

export async function saveUnitSystem(db: SQLiteDatabase, unit: UnitSystem) {
  return databaseWrite(db, async () => {
    await db.runAsync(
      'INSERT INTO body_preferences (id, unit_system) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET unit_system = excluded.unit_system',
      unit,
    );
  });
}
