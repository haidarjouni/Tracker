import type { SQLiteDatabase } from 'expo-sqlite';
import { launchImageLibraryAsync } from 'expo-image-picker';

import { countPhotoReferences } from '@/features/exercises/repository';
import {
  photoUri,
  pickExercisePhoto,
  removeUnusedPhoto,
  storeExercisePhoto,
} from '@/features/exercises/photos';

const mockDelete = jest.fn();
const mockCopy = jest.fn();
const mockDirectoryCreate = jest.fn();
const mockContext = {
  resize: jest.fn(),
  renderAsync: jest.fn(),
  release: jest.fn(),
};
const mockRendered = { saveAsync: jest.fn(), release: jest.fn() };
jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-photo' }));
jest.mock('expo-file-system', () => ({
  Paths: { document: 'file:///private' },
  Directory: class {
    create = mockDirectoryCreate;
  },
  File: class {
    uri: string;
    exists = true;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    delete() {
      mockDelete(this.uri);
    }
    copy(destination: { uri: string }) {
      return mockCopy(this.uri, destination.uri);
    }
  },
}));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: () => mockContext },
  SaveFormat: { JPEG: 'jpeg' },
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('@/features/exercises/repository');

beforeEach(() => {
  jest.clearAllMocks();
  mockContext.renderAsync.mockResolvedValue(mockRendered);
  mockRendered.saveAsync.mockResolvedValue({
    uri: 'file:///cache/resized.jpg',
  });
  mockCopy.mockResolvedValue(undefined);
  jest.mocked(countPhotoReferences).mockResolvedValue(0);
});

it('accepts only private relative photo paths and rejects traversal or remote URLs', () => {
  expect(photoUri('exercise-photos/test-photo.jpg')).toBe(
    'file:///private/exercise-photos/test-photo.jpg',
  );
  for (const path of [
    null,
    '../outside.jpg',
    'exercise-photos/../outside.jpg',
    '/tmp/image.jpg',
    'https://example.com/image.jpg',
  ])
    expect(photoUri(path)).toBeUndefined();
});

it('does not mutate an exercise when photo selection is canceled', async () => {
  jest
    .mocked(launchImageLibraryAsync)
    .mockResolvedValueOnce({ canceled: true, assets: null });
  await expect(pickExercisePhoto()).resolves.toBeNull();
  expect(mockCopy).not.toHaveBeenCalled();
});

it('rejects unreadable dimensions from the system picker', async () => {
  jest.mocked(launchImageLibraryAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [{ uri: 'file:///bad.jpg', width: 0, height: 0 }],
  });
  await expect(pickExercisePhoto()).rejects.toThrow(/readable photo/);
});

it('resizes, compresses, and copies a photo privately while releasing temporary resources', async () => {
  await expect(
    storeExercisePhoto({
      uri: 'file:///picked.jpg',
      width: 3000,
      height: 2000,
    }),
  ).resolves.toBe('exercise-photos/test-photo.jpg');
  expect(mockContext.resize).toHaveBeenCalledWith({ width: 1024 });
  expect(mockRendered.saveAsync).toHaveBeenCalledWith({
    format: 'jpeg',
    compress: 0.8,
  });
  expect(mockCopy).toHaveBeenCalledWith(
    'file:///cache/resized.jpg',
    'file:///private/exercise-photos/test-photo.jpg',
  );
  expect(mockDelete).toHaveBeenCalledWith('file:///cache/resized.jpg');
  expect(mockRendered.release).toHaveBeenCalled();
  expect(mockContext.release).toHaveBeenCalled();
});

it('does not upscale small images and uses height to constrain tall images', async () => {
  await storeExercisePhoto({
    uri: 'file:///small.jpg',
    width: 400,
    height: 600,
  });
  expect(mockContext.resize).not.toHaveBeenCalled();
  await storeExercisePhoto({
    uri: 'file:///tall.jpg',
    width: 1200,
    height: 2000,
  });
  expect(mockContext.resize).toHaveBeenCalledWith({ height: 1024 });
});

it('cleans staged output and cached files after a copy failure', async () => {
  mockCopy.mockRejectedValueOnce(new Error('Storage full'));
  await expect(
    storeExercisePhoto({
      uri: 'file:///picked.jpg',
      width: 1000,
      height: 1000,
    }),
  ).rejects.toThrow('Storage full');
  expect(mockDelete).toHaveBeenCalledWith(
    'file:///private/exercise-photos/test-photo.jpg',
  );
  expect(mockDelete).toHaveBeenCalledWith('file:///cache/resized.jpg');
  expect(mockContext.release).toHaveBeenCalled();
});

it('retains photos still referenced by duplicated or archived definitions', async () => {
  const db = {} as SQLiteDatabase;
  jest.mocked(countPhotoReferences).mockResolvedValueOnce(2);
  await removeUnusedPhoto(db, 'exercise-photos/shared.jpg');
  expect(mockDelete).not.toHaveBeenCalled();
  await removeUnusedPhoto(db, 'exercise-photos/unused.jpg');
  expect(mockDelete).toHaveBeenCalledWith(
    'file:///private/exercise-photos/unused.jpg',
  );
});
