import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';

import { listExercises } from '@/features/exercises/repository';
import type { ExerciseListItem } from '@/features/exercises/types';
import { useExerciseBrowser } from '@/features/exercises/useExerciseBrowser';

let mockFocused = true;
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import('react')>('react');
    React.useEffect(() => {
      if (mockFocused) return effect();
    }, [effect, mockFocused]);
  },
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('@/features/exercises/repository');

const db = {} as SQLiteDatabase;
const read = jest.mocked(listExercises);
const row = (index: number): ExerciseListItem => ({
  id: `repdb:test-${index}`,
  name: `Exercise ${index}`,
  equipment: 'barbell',
  mode: 'weight_reps',
  primaryMuscle: 'pectoralis_major',
  secondaryMuscles: [],
  instructions: ['Press with control.'],
  assetKey: null,
  photoPath: null,
  isCustom: false,
  archived: false,
  unit: null,
  isUnilateral: false,
  section: 'library',
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  read.mockResolvedValue([]);
});

it('loads a page, deduplicates repeated end-reached calls, and stops at the end', async () => {
  read
    .mockResolvedValueOnce(Array.from({ length: 40 }, (_, index) => row(index)))
    .mockResolvedValueOnce([row(40)]);
  const { result } = await renderHook(useExerciseBrowser);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.rows).toHaveLength(40);
  await act(() => {
    result.current.loadMore();
    result.current.loadMore();
  });
  await waitFor(() => expect(result.current.rows).toHaveLength(41));
  expect(read).toHaveBeenCalledTimes(2);
  expect(read).toHaveBeenLastCalledWith(
    db,
    expect.objectContaining({ offset: 40, limit: 40 }),
  );
  await act(() => result.current.loadMore());
  expect(read).toHaveBeenCalledTimes(2);
});

it('retains search and filters and loaded pages after returning from details', async () => {
  read.mockImplementation(async (_db, filters) =>
    Array.from({ length: filters?.limit ?? 40 }, (_, index) =>
      row((filters?.offset ?? 0) + index),
    ),
  );
  const { result, rerender } = await renderHook(useExerciseBrowser);
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.setEquipment('barbell'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.setMuscle('pectoralis_major'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.rows).toHaveLength(80));
  mockFocused = false;
  await rerender({});
  mockFocused = true;
  await rerender({});
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.equipment).toBe('barbell');
  expect(result.current.muscle).toBe('pectoralis_major');
  expect(result.current.rows).toHaveLength(80);
  expect(new Set(result.current.rows.map((entry) => entry.id)).size).toBe(80);
});

it('ignores a stale result after the filter changes', async () => {
  const stale = deferred<ExerciseListItem[]>();
  read.mockReturnValueOnce(stale.promise).mockResolvedValue([row(2)]);
  const { result } = await renderHook(useExerciseBrowser);
  await act(() => result.current.setEquipment('dumbbell'));
  await waitFor(() => expect(result.current.rows[0]?.id).toBe(row(2).id));
  await act(() => stale.resolve([row(1)]));
  expect(result.current.rows.map((entry) => entry.id)).toEqual([row(2).id]);
  expect(result.current.error).toBe('');
});

it('debounces search and forwards the complete selected filter combination', async () => {
  const { result } = await renderHook(useExerciseBrowser);
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => {
    result.current.setQuery('bench');
    result.current.setEquipment('barbell');
    result.current.setMuscle('pectoralis_major');
  });
  await waitFor(() =>
    expect(read).toHaveBeenLastCalledWith(
      db,
      expect.objectContaining({
        query: 'bench',
        equipment: 'barbell',
        muscle: 'pectoralis_major',
        offset: 0,
      }),
    ),
  );
});

it('reports a failed read and retries without leaking database details', async () => {
  read
    .mockRejectedValueOnce(new Error('private database path'))
    .mockResolvedValue([row(3)]);
  const { result } = await renderHook(useExerciseBrowser);
  await waitFor(() => expect(result.current.error).toBeTruthy());
  expect(result.current.error).not.toContain('private');
  expect(result.current.loading).toBe(false);
  await act(() => result.current.reload());
  expect(result.current.error).toBe('');
  expect(result.current.rows).toEqual([row(3)]);
});

it('does not accept pending data after the browser loses focus', async () => {
  const pending = deferred<ExerciseListItem[]>();
  read.mockReturnValueOnce(pending.promise);
  const { result, rerender } = await renderHook(useExerciseBrowser);
  mockFocused = false;
  await rerender({});
  await act(() => pending.resolve([row(4)]));
  expect(result.current.rows).toEqual([]);
});
