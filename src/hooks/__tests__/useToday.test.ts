import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { useToday } from '../useToday';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('useToday', () => {
  test('useToday updates when the app becomes active', async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 1, 23, 59) });
    let listener: ((s: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler as (s: AppStateStatus) => void;
      return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
    });
    const { result } = await renderHook(() => useToday());
    expect(result.current).toBe('2026-12-01');
    jest.setSystemTime(new Date(2026, 11, 2, 0, 1));
    await act(async () => listener?.('active'));
    expect(result.current).toBe('2026-12-02');
  });
});
