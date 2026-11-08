import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';

import * as repository from '@/features/workouts/repository';
import type { RoutineGroup } from '@/features/workouts/types';
import { useRoutine } from '@/features/workouts/useRoutine';
import { useRoutines } from '@/features/workouts/useRoutines';

jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(callback, [callback]);
  },
}));
jest.mock('@/features/workouts/repository');

const db = {} as SQLiteDatabase;
const repo = jest.mocked(repository);
const routine = { id: 'pull', name: 'Pull', folderId: null, position: 0 };
const groups: RoutineGroup[] = [
  {
    id: null,
    name: 'My Routines',
    position: -1,
    expanded: true,
    routines: [routine],
  },
];

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  repo.listRoutineGroups.mockResolvedValue(groups);
  repo.getRoutine.mockResolvedValue(routine);
  repo.createRoutine.mockResolvedValue('new-routine');
  repo.renameRoutine.mockResolvedValue(undefined);
  repo.duplicateRoutine.mockResolvedValue('copy');
  repo.deleteRoutine.mockResolvedValue(undefined);
});

it('loads groups and recovers from a failed initial read', async () => {
  repo.listRoutineGroups.mockRejectedValueOnce(new Error('Database locked'));
  const { result } = await renderHook(useRoutines);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.error).toMatch(/load routines/i);
  expect(result.current.groups).toEqual([]);
  await act(async () => result.current.reload());
  expect(result.current.groups).toEqual(groups);
  expect(result.current.error).toBe('');
});

it('retains committed groups when a write fails and allows retry', async () => {
  const { result } = await renderHook(useRoutines);
  await waitFor(() => expect(result.current.loading).toBe(false));
  repo.createRoutine.mockRejectedValueOnce(new Error('Disk full'));
  await act(async () => {
    await expect(result.current.createRoutine('Tuesday Pull')).rejects.toThrow(
      'Disk full',
    );
  });
  expect(result.current.groups).toEqual(groups);
  expect(result.current.error).toMatch(/save/i);
  expect(result.current.saving).toBe(false);
  await act(async () => {
    await expect(result.current.createRoutine('Tuesday Pull')).resolves.toBe(
      'new-routine',
    );
  });
  expect(repo.createRoutine).toHaveBeenCalledTimes(2);
  expect(result.current.error).toBe('');
});

it('does not turn a committed create into a duplicate retry when refresh fails', async () => {
  const { result } = await renderHook(useRoutines);
  await waitFor(() => expect(result.current.loading).toBe(false));
  repo.listRoutineGroups.mockRejectedValueOnce(
    new Error('Refresh unavailable'),
  );
  await act(async () => {
    await expect(result.current.createRoutine('Tuesday Pull')).resolves.toBe(
      'new-routine',
    );
  });
  expect(repo.createRoutine).toHaveBeenCalledTimes(1);
  expect(result.current.error).toMatch(/load routines/i);
  expect(result.current.groups).toEqual(groups);
  await act(async () => result.current.reload());
  expect(repo.createRoutine).toHaveBeenCalledTimes(1);
  expect(result.current.error).toBe('');
});

it('blocks a second submission synchronously while a command is committing', async () => {
  let finish!: (id: string) => void;
  repo.createRoutine.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { result } = await renderHook(useRoutines);
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => {
    const first = result.current.createRoutine('Pull');
    await expect(result.current.createRoutine('Pull')).rejects.toThrow(
      /already/i,
    );
    finish('new-routine');
    await first;
  });
  expect(repo.createRoutine).toHaveBeenCalledTimes(1);
  expect(result.current.saving).toBe(false);
});

it('ignores an outdated refresh completing after a newer refresh', async () => {
  const { result } = await renderHook(useRoutines);
  await waitFor(() => expect(result.current.loading).toBe(false));
  let finishOld!: (next: RoutineGroup[]) => void;
  repo.listRoutineGroups.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishOld = resolve;
      }),
  );
  const newer = [{ ...groups[0], name: 'Latest snapshot' }];
  repo.listRoutineGroups.mockResolvedValueOnce(newer);
  await act(async () => {
    const oldRead = result.current.reload();
    await result.current.reload();
    finishOld(groups);
    await oldRead;
  });
  expect(result.current.groups).toEqual(newer);
});

it('loads a missing routine as unavailable and refreshes when its route ID changes', async () => {
  repo.getRoutine.mockResolvedValueOnce(null);
  const { result, rerender } = await renderHook(
    ({ id }: { id: string }) => useRoutine(id),
    { initialProps: { id: 'missing' } },
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.routine).toBeNull();
  await rerender({ id: 'pull' });
  await waitFor(() => expect(result.current.routine).toEqual(routine));
  expect(repo.getRoutine).toHaveBeenLastCalledWith(db, 'pull');
});

it('retains routine detail after failed rename and reloads its successful retry', async () => {
  const { result } = await renderHook(() => useRoutine('pull'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  repo.renameRoutine.mockRejectedValueOnce(new Error('Disk full'));
  await act(async () => {
    await expect(result.current.rename('Pull A')).rejects.toThrow('Disk full');
  });
  expect(result.current.routine).toEqual(routine);
  expect(result.current.error).toMatch(/save/i);
  repo.getRoutine.mockResolvedValueOnce({ ...routine, name: 'Pull A' });
  await act(async () => result.current.rename('Pull A'));
  expect(result.current.routine?.name).toBe('Pull A');
  expect(result.current.error).toBe('');
});

it('duplicates the current detail and keeps the original routine loaded', async () => {
  const { result } = await renderHook(() => useRoutine('pull'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => {
    await expect(result.current.duplicate()).resolves.toBe('copy');
  });
  expect(repo.duplicateRoutine).toHaveBeenCalledWith(db, 'pull');
  expect(result.current.routine).toEqual(routine);
  expect(result.current.saving).toBe(false);
});

it('retains detail after a failed deletion and permits a successful retry', async () => {
  const { result } = await renderHook(() => useRoutine('pull'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  repo.deleteRoutine.mockRejectedValueOnce(new Error('Disk full'));
  await act(async () => {
    await expect(result.current.remove()).rejects.toThrow('Disk full');
  });
  expect(result.current.routine).toEqual(routine);
  expect(result.current.error).toMatch(/save/i);
  expect(result.current.saving).toBe(false);
  repo.getRoutine.mockResolvedValueOnce(null);
  await act(async () => result.current.remove());
  expect(repo.deleteRoutine).toHaveBeenCalledWith(db, 'pull');
  expect(result.current.routine).toBeNull();
  expect(result.current.error).toBe('');
});
