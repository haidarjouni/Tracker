import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';

import { getExercise } from '@/features/exercises/repository';
import { pickExercisePhoto } from '@/features/exercises/photos';
import { saveExerciseWithPhoto } from '@/features/exercises/saveWithPhoto';
import { useCustomExerciseEditor } from '@/features/exercises/useCustomExerciseEditor';
import type { Exercise } from '@/features/exercises/types';

jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('@/features/exercises/repository');
jest.mock('@/features/exercises/photos', () => ({
  pickExercisePhoto: jest.fn(),
}));
jest.mock('@/features/exercises/saveWithPhoto', () => ({
  saveExerciseWithPhoto: jest.fn(),
}));

const db = {} as SQLiteDatabase;
const save = jest.mocked(saveExerciseWithPhoto);
const pick = jest.mocked(pickExercisePhoto);
const existing: Exercise = {
  id: 'custom:old',
  name: 'My Curl',
  equipment: 'dumbbell',
  mode: 'weight_reps',
  primaryMuscle: 'biceps_brachii',
  secondaryMuscles: [],
  instructions: ['Curl slowly.'],
  photoPath: null,
  assetKey: null,
  isCustom: true,
  archived: false,
  unit: null,
  isUnilateral: false,
};
let alert: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  jest.mocked(getExercise).mockResolvedValue(existing);
  save.mockResolvedValue({
    id: 'custom:saved',
    photoPath: null,
    photoError: '',
    photoSaved: true,
  });
  pick.mockResolvedValue(null);
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => alert.mockRestore());

it('validates required fields without claiming a save', async () => {
  const { result } = await renderHook(() => useCustomExerciseEditor());
  let accepted = true;
  await act(async () => {
    accepted = await result.current.save();
  });
  expect(accepted).toBe(false);
  expect(result.current.error).toMatch(/name/i);
  expect(save).not.toHaveBeenCalled();
  expect(result.current.saved).toBe(false);
});

it('preserves typed changes after a database failure and can retry the same draft', async () => {
  save.mockRejectedValueOnce(new Error('Disk full'));
  const { result } = await renderHook(() =>
    useCustomExerciseEditor('custom:old'),
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.edit('name', 'Renamed Curl'));
  expect(result.current.dirty).toBe(true);
  await act(() => result.current.save());
  expect(result.current.draft.name).toBe('Renamed Curl');
  expect(result.current.dirty).toBe(true);
  expect(result.current.error).toMatch(/edits are still here/i);
  await act(() => result.current.save());
  expect(save).toHaveBeenLastCalledWith(
    db,
    expect.objectContaining({ name: 'Renamed Curl' }),
    'custom:old',
    { kind: 'keep' },
  );
  expect(result.current.dirty).toBe(false);
  expect(result.current.saved).toBe(true);
});

it('keeps a canceled photo selection unchanged', async () => {
  const { result } = await renderHook(() =>
    useCustomExerciseEditor('custom:old'),
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.pickPhoto());
  expect(result.current.photo).toEqual({ kind: 'keep' });
  expect(result.current.dirty).toBe(false);
  expect(result.current.error).toBe('');
});

it('retains failed photo changes for retry and reuses the already-saved exercise identity', async () => {
  const asset = { uri: 'file:///picked.jpg', width: 100, height: 100 };
  pick.mockResolvedValue(asset);
  save.mockResolvedValueOnce({
    id: 'custom:saved',
    photoPath: null,
    photoError: 'Photo copy failed',
    photoSaved: false,
  });
  const { result } = await renderHook(() => useCustomExerciseEditor());
  await act(() => {
    result.current.edit('name', 'My New Curl');
    result.current.edit('equipment', 'dumbbell');
    result.current.edit('primaryMuscle', 'biceps_brachii');
  });
  await act(() => result.current.pickPhoto());
  await act(() => result.current.save());
  expect(result.current.id).toBe('custom:saved');
  expect(result.current.error).toBe('Photo copy failed');
  expect(result.current.photo).toEqual({ kind: 'replace', asset });
  expect(result.current.dirty).toBe(true);
  await act(() => result.current.save());
  expect(save).toHaveBeenLastCalledWith(
    db,
    expect.objectContaining({ name: 'My New Curl' }),
    'custom:saved',
    { kind: 'replace', asset },
  );
  expect(result.current.saved).toBe(true);
  expect(result.current.photo).toEqual({ kind: 'keep' });
});

it('guards unsaved navigation and respects Keep editing or explicit Discard', async () => {
  const proceed = jest.fn();
  const { result } = await renderHook(() =>
    useCustomExerciseEditor('custom:old'),
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.edit('name', 'Edited Curl'));
  await act(() => result.current.requestChange(proceed));
  expect(proceed).not.toHaveBeenCalled();
  const firstButtons = alert.mock.calls[0][2] as {
    text: string;
    onPress: () => void;
  }[];
  await act(() =>
    firstButtons.find((button) => button.text === 'Keep editing')!.onPress(),
  );
  expect(result.current.draft.name).toBe('Edited Curl');
  await act(() => result.current.requestChange(proceed));
  const secondButtons = alert.mock.calls[1][2] as {
    text: string;
    onPress: () => void;
  }[];
  await act(() =>
    secondButtons.find((button) => button.text === 'Discard')!.onPress(),
  );
  expect(proceed).toHaveBeenCalledTimes(1);
  expect(result.current.dirty).toBe(false);
  expect(result.current.draft.name).toBe('My Curl');
});

it('does not silently edit an archived or built-in definition', async () => {
  jest
    .mocked(getExercise)
    .mockResolvedValueOnce({ ...existing, archived: true });
  const { result } = await renderHook(() =>
    useCustomExerciseEditor(existing.id),
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.loadError).toBeTruthy();
  await act(() => result.current.edit('name', 'Should not edit'));
  await act(() => result.current.save());
  expect(save).not.toHaveBeenCalled();
});
