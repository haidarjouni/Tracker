import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { AppState, type AppStateStatus } from 'react-native';

import { getUnitSystem } from '@/features/body/repository';
import type { BodyRecord } from '@/features/body/types';
import { getHomeMeasurements } from '@/features/home/repository';
import { useHomeData } from '@/features/home/useHomeData';

let mockFocused = true;
let mockToday = '2026-11-05';
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import('react')>('react');
    React.useEffect(() => {
      if (mockFocused) return effect();
    }, [effect, mockFocused]);
  },
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('@/features/body/repository', () => ({ getUnitSystem: jest.fn() }));
jest.mock('@/features/body/useLocalToday', () => ({
  useLocalToday: () => mockToday,
}));
jest.mock('@/features/home/repository');

const db = {} as SQLiteDatabase;
const read = jest.mocked(getHomeMeasurements);
const units = jest.mocked(getUnitSystem);
const records: BodyRecord[] = [
  { date: '2026-11-05', weightKg: 79.6, waistCm: null, steps: null },
];
const listeners = new Set<(state: AppStateStatus) => void>();
let appStateSpy: jest.SpyInstance;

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
  mockToday = '2026-11-05';
  listeners.clear();
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  read.mockResolvedValue(records);
  units.mockResolvedValue('metric');
  appStateSpy = jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event, listener) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    });
});

afterEach(() => appStateSpy.mockRestore());

it('reads saved measurements and unit preference together, through the local date', async () => {
  units.mockResolvedValue('imperial');
  const { result } = await renderHook(useHomeData);
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(read).toHaveBeenCalledWith(db, '2026-11-05');
  expect(result.current.records).toEqual(records);
  expect(result.current.unit).toBe('imperial');
  expect(result.current.revision).toBe(1);
});

it('retries a read failure without exposing a database error', async () => {
  read.mockRejectedValueOnce(new Error('Private database path'));
  const { result } = await renderHook(useHomeData);
  await waitFor(() => expect(result.current.error).toBe(true));
  expect(result.current.loading).toBe(false);
  expect(result.current.records).toEqual([]);
  await act(() => result.current.reload());
  expect(result.current.error).toBe(false);
  expect(result.current.records).toEqual(records);
});

it('refreshes records and units on returning from Body and on same-day foregrounding', async () => {
  const { result, rerender } = await renderHook(useHomeData);
  mockFocused = false;
  await rerender({});
  expect(listeners.size).toBe(0);
  const edited = [{ ...records[0], weightKg: 79.4, waistCm: 89.4 }];
  read.mockResolvedValue(edited);
  units.mockResolvedValue('imperial');
  mockFocused = true;
  await rerender({});
  await waitFor(() => expect(result.current.revision).toBe(2));
  expect(result.current.records).toEqual(edited);
  expect(result.current.unit).toBe('imperial');
  read.mockResolvedValue(records);
  await act(() => {
    listeners.forEach((listener) => listener('active'));
  });
  await waitFor(() => expect(result.current.revision).toBe(3));
  expect(result.current.records).toEqual(records);
});

it('reloads when the local day changes, including Monday reset', async () => {
  mockToday = '2026-11-08';
  const { result, rerender } = await renderHook(useHomeData);
  mockToday = '2026-11-09';
  await rerender({});
  await waitFor(() => expect(result.current.revision).toBe(2));
  expect(read).toHaveBeenLastCalledWith(db, '2026-11-09');
  expect(result.current.today).toBe('2026-11-09');
});

it('ignores both stale successes and stale failures after a newer request', async () => {
  const old = deferred<BodyRecord[]>();
  read.mockReturnValueOnce(old.promise);
  const { result } = await renderHook(useHomeData);
  expect(result.current.loading).toBe(true);
  await act(() => result.current.reload());
  expect(result.current.records).toEqual(records);
  await act(() => old.resolve([]));
  expect(result.current.records).toEqual(records);
  expect(result.current.revision).toBe(1);
  const staleFailure = deferred<BodyRecord[]>();
  read.mockReturnValueOnce(staleFailure.promise);
  let pending!: Promise<void>;
  await act(() => {
    pending = result.current.reload();
  });
  await act(() => result.current.reload());
  await act(() => staleFailure.reject(new Error('Old failure')));
  await pending;
  expect(result.current.error).toBe(false);
  expect(result.current.records).toEqual(records);
});

it('invalidates pending requests on blur and removes the foreground listener on unmount', async () => {
  const pending = deferred<BodyRecord[]>();
  read.mockReturnValueOnce(pending.promise);
  const { result, rerender, unmount } = await renderHook(useHomeData);
  mockFocused = false;
  await rerender({});
  await act(() => pending.resolve(records));
  expect(result.current.records).toEqual([]);
  expect(result.current.revision).toBe(0);
  mockFocused = true;
  await rerender({});
  expect(listeners.size).toBe(1);
  await unmount();
  expect(listeners.size).toBe(0);
});

it('uses a bound, chronological query that includes steps-only records and excludes future records', async () => {
  const actual = jest.requireActual<
    typeof import('@/features/home/repository')
  >('@/features/home/repository');
  const getAllAsync = jest.fn().mockResolvedValue(records);
  await actual.getHomeMeasurements(
    { getAllAsync } as unknown as SQLiteDatabase,
    '2026-11-05',
  );
  const [sql, date] = getAllAsync.mock.calls[0];
  expect(sql).toContain('date <= ?');
  expect(sql).toContain(
    '(weight_kg IS NOT NULL OR waist_cm IS NOT NULL OR steps IS NOT NULL)',
  );
  expect(sql).toContain('ORDER BY date ASC');
  expect(date).toBe('2026-11-05');
});
