import type { SQLiteDatabase } from 'expo-sqlite';

import {
  removeUnusedPhoto,
  storeExercisePhoto,
  type PickedPhoto,
} from './photos';
import { saveCustomExercise } from './repository';
import type { CustomExerciseInput } from './types';

export type PhotoChange =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'replace'; asset: PickedPhoto };

export async function saveExerciseWithPhoto(
  db: SQLiteDatabase,
  input: CustomExerciseInput,
  id: string | undefined,
  change: PhotoChange,
) {
  let photoPath = change.kind === 'remove' ? null : input.photoPath;
  let staged: string | null = null;
  let photoError = '';
  if (change.kind === 'replace') {
    try {
      staged = await storeExercisePhoto(change.asset);
      photoPath = staged;
    } catch {
      photoError =
        'Exercise saved, but the photo could not be copied. Retry Save to try the photo again, or remove it.';
    }
  }
  let savedId: string;
  try {
    savedId = await saveCustomExercise(db, { ...input, photoPath }, id);
  } catch (error) {
    if (staged) await removeUnusedPhoto(db, staged).catch(() => {});
    throw error;
  }
  if (input.photoPath !== photoPath) {
    await removeUnusedPhoto(db, input.photoPath).catch(() => {
      photoError =
        'Exercise saved. An unused old photo could not be removed from this device.';
    });
  }
  return {
    id: savedId,
    photoPath,
    photoError,
    photoSaved: change.kind !== 'replace' || staged !== null,
  };
}
