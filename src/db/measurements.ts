import type { SQLiteDatabase } from 'expo-sqlite';

export type MetricType = 'weight' | 'waist' | 'steps';
export type Measurement = {
  id: number;
  type: MetricType;
  date: string;
  value: number;
  created_at: string;
};

const RANGES: Record<MetricType, [min: number, max: number]> = {
  weight: [20, 400],
  waist: [30, 250],
  steps: [0, 100000],
};

function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export async function upsertMeasurement(
  db: SQLiteDatabase,
  type: MetricType,
  date: string,
  value: number
): Promise<void> {
  const range = RANGES[type];
  if (!range) throw new RangeError(`Unknown metric type: ${type}`);
  if (!isValidDate(date)) throw new RangeError(`Invalid date: ${date}`);
  const [min, max] = range;
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${type} must be between ${min} and ${max}`);
  }
  if (type === 'steps' && !Number.isInteger(value)) {
    throw new RangeError('steps must be a whole number');
  }
  await db.runAsync(
    `INSERT INTO measurements (type, date, value, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(type, date) DO UPDATE SET value = excluded.value, created_at = excluded.created_at`,
    [type, date, value, new Date().toISOString()]
  );
}

// The delete and the upsert share one transaction, so an invalid toDate or value rolls the delete back.
export async function moveMeasurement(
  db: SQLiteDatabase,
  type: MetricType,
  fromDate: string,
  toDate: string,
  value: number
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM measurements WHERE type = ? AND date = ?', [type, fromDate]);
    await upsertMeasurement(db, type, toDate, value);
  });
}

export function listMeasurements(db: SQLiteDatabase, type: MetricType): Promise<Measurement[]> {
  return db.getAllAsync<Measurement>(
    'SELECT id, type, date, value, created_at FROM measurements WHERE type = ? ORDER BY date ASC',
    [type]
  );
}

export function listAllMeasurements(db: SQLiteDatabase): Promise<Measurement[]> {
  return db.getAllAsync<Measurement>('SELECT id, type, date, value, created_at FROM measurements ORDER BY date ASC');
}

export async function deleteMeasurement(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM measurements WHERE id = ?', [id]);
}
