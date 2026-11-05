import type { SQLiteDatabase } from 'expo-sqlite';

import type { BodyRecord } from '@/features/body/types';

export function getHomeMeasurements(db: SQLiteDatabase, today: string) {
  return db.getAllAsync<BodyRecord>(
    `SELECT date, weight_kg AS weightKg, waist_cm AS waistCm, steps
     FROM body_records
     WHERE date <= ? AND (weight_kg IS NOT NULL OR waist_cm IS NOT NULL OR steps IS NOT NULL)
     ORDER BY date ASC`,
    today,
  );
}
