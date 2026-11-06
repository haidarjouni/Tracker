import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';
import type { SQLiteDatabase } from 'expo-sqlite';

import { countPhotoReferences } from './repository';

export type PickedPhoto = { uri: string; width: number; height: number };
const privatePath = /^exercise-photos\/[a-z0-9-]+\.jpg$/i;

export function photoUri(path: string | null): string | undefined {
  return path && privatePath.test(path)
    ? new File(Paths.document, path).uri
    : undefined;
}

export async function pickExercisePhoto(): Promise<PickedPhoto | null> {
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    allowsEditing: false,
    quality: 0.9,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset || asset.width <= 0 || asset.height <= 0)
    throw new Error('Choose a readable photo.');
  return { uri: asset.uri, width: asset.width, height: asset.height };
}

export async function storeExercisePhoto(asset: PickedPhoto): Promise<string> {
  const directory = new Directory(Paths.document, 'exercise-photos');
  directory.create({ idempotent: true, intermediates: true });
  const relativePath = `exercise-photos/${randomUUID()}.jpg`;
  const destination = new File(Paths.document, relativePath);
  const context = ImageManipulator.manipulate(asset.uri);
  let rendered: Awaited<ReturnType<typeof context.renderAsync>> | undefined;
  let cached: File | undefined;
  try {
    if (Math.max(asset.width, asset.height) > 1024)
      context.resize(
        asset.width >= asset.height ? { width: 1024 } : { height: 1024 },
      );
    rendered = await context.renderAsync();
    const result = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.8,
    });
    cached = new File(result.uri);
    await cached.copy(destination);
    return relativePath;
  } catch (error) {
    try {
      if (destination.exists) destination.delete();
    } catch {
      /* Keep the original copy error. */
    }
    throw error;
  } finally {
    try {
      if (cached?.exists) cached.delete();
    } catch {
      /* Cache cleanup must not invalidate a private copy. */
    }
    rendered?.release();
    context.release();
  }
}

// Archived exercises and duplicates still own their images. Never remove a shared copy.
export async function removeUnusedPhoto(
  db: SQLiteDatabase,
  path: string | null,
) {
  if (!path || !privatePath.test(path)) return;
  if ((await countPhotoReferences(db, path)) !== 0) return;
  const file = new File(Paths.document, path);
  if (file.exists) file.delete();
}
