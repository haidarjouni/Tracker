import type { SQLiteDatabase } from 'expo-sqlite';

import {
  removeUnusedPhoto,
  storeExercisePhoto,
} from '@/features/exercises/photos';
import { saveCustomExercise } from '@/features/exercises/repository';
import { saveExerciseWithPhoto } from '@/features/exercises/saveWithPhoto';
import type { CustomExerciseInput } from '@/features/exercises/types';

jest.mock('@/features/exercises/photos', () => ({
  removeUnusedPhoto: jest.fn(),
  storeExercisePhoto: jest.fn(),
}));
jest.mock('@/features/exercises/repository');

const db = {} as SQLiteDatabase;
const save = jest.mocked(saveCustomExercise);
const store = jest.mocked(storeExercisePhoto);
const remove = jest.mocked(removeUnusedPhoto);
const input: CustomExerciseInput = {
  name: 'Curl',
  equipment: 'dumbbell',
  mode: 'weight_reps',
  primaryMuscle: 'biceps_brachii',
  secondaryMuscles: [],
  instructions: [],
  photoPath: 'exercise-photos/old.jpg',
  isUnilateral: false,
};
const asset = { uri: 'file:///picked.jpg', width: 3000, height: 2000 };

beforeEach(() => {
  jest.clearAllMocks();
  save.mockResolvedValue('custom:test');
  store.mockResolvedValue('exercise-photos/new.jpg');
  remove.mockResolvedValue(undefined);
});

it('commits a replacement before releasing the old photo', async () => {
  const result = await saveExerciseWithPhoto(db, input, 'custom:test', {
    kind: 'replace',
    asset,
  });
  expect(store).toHaveBeenCalledWith(asset);
  expect(save).toHaveBeenCalledWith(
    db,
    { ...input, photoPath: 'exercise-photos/new.jpg' },
    'custom:test',
  );
  expect(remove).toHaveBeenCalledWith(db, input.photoPath);
  expect(save.mock.invocationCallOrder[0]).toBeLessThan(
    remove.mock.invocationCallOrder[0],
  );
  expect(result).toEqual({
    id: 'custom:test',
    photoPath: 'exercise-photos/new.jpg',
    photoError: '',
    photoSaved: true,
  });
});

it('retains usable text and the prior image after a copy failure', async () => {
  store.mockRejectedValueOnce(new Error('Storage full'));
  const result = await saveExerciseWithPhoto(db, input, 'custom:test', {
    kind: 'replace',
    asset,
  });
  expect(save).toHaveBeenCalledWith(db, input, 'custom:test');
  expect(result).toMatchObject({
    id: 'custom:test',
    photoPath: input.photoPath,
    photoSaved: false,
  });
  expect(result.photoError).toMatch(/photo/i);
  expect(remove).not.toHaveBeenCalled();
});

it('cleans an unused staged photo after a database failure and leaves the old copy intact', async () => {
  save.mockRejectedValueOnce(new Error('Database locked'));
  await expect(
    saveExerciseWithPhoto(db, input, 'custom:test', { kind: 'replace', asset }),
  ).rejects.toThrow('Database locked');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith(db, 'exercise-photos/new.jpg');
});

it('removes the database photo reference before cleaning the physical file', async () => {
  const result = await saveExerciseWithPhoto(db, input, 'custom:test', {
    kind: 'remove',
  });
  expect(save).toHaveBeenCalledWith(
    db,
    { ...input, photoPath: null },
    'custom:test',
  );
  expect(store).not.toHaveBeenCalled();
  expect(remove).toHaveBeenCalledWith(db, input.photoPath);
  expect(result).toMatchObject({
    photoPath: null,
    photoError: '',
    photoSaved: true,
  });
});

it('keeps the saved exercise and reports cleanup failure without undoing its new photo', async () => {
  remove.mockRejectedValueOnce(new Error('File busy'));
  const result = await saveExerciseWithPhoto(db, input, 'custom:test', {
    kind: 'replace',
    asset,
  });
  expect(result).toMatchObject({
    id: 'custom:test',
    photoPath: 'exercise-photos/new.jpg',
    photoSaved: true,
  });
  expect(result.photoError).toMatch(/unused old photo/i);
});

it('does no filesystem work when the existing photo is kept', async () => {
  expect(
    await saveExerciseWithPhoto(db, input, 'custom:test', { kind: 'keep' }),
  ).toMatchObject({ photoPath: input.photoPath, photoError: '' });
  expect(store).not.toHaveBeenCalled();
  expect(remove).not.toHaveBeenCalled();
});
