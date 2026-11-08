import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, BackHandler } from 'react-native';
import { useAnimatedReaction } from 'react-native-reanimated';

import type { RoutineGroup } from '@/features/workouts/types';
import { useRoutineDrag } from '@/features/workouts/useRoutineDrag';

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(callback, [callback]);
  },
}));
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (callback: (...args: unknown[]) => void, ...args: unknown[]) =>
    callback(...args),
}));
jest.mock('react-native-reanimated', () => ({
  useAnimatedReaction: jest.fn(),
  useFrameCallback: jest.fn(),
  scrollTo: jest.fn(),
  useAnimatedScrollHandler: (handler: unknown) => handler,
  useAnimatedRef: () => {
    const { useRef } = jest.requireActual<typeof import('react')>('react');
    return useRef(null);
  },
  useSharedValue: (initial: unknown) => {
    const { useRef } = jest.requireActual<typeof import('react')>('react');
    return useRef({
      value: initial,
      get() {
        return this.value;
      },
      set(next: unknown) {
        this.value = typeof next === 'function' ? next(this.value) : next;
      },
    }).current;
  },
}));

const source = { id: 'pull', name: 'Pull', folderId: null, position: 0 };
const groups: RoutineGroup[] = [
  {
    id: null,
    name: 'My Routines',
    position: -1,
    expanded: true,
    routines: [source],
  },
  { id: 'ppl', name: 'PPL', position: 0, expanded: false, routines: [] },
];

let announce: jest.SpyInstance;
let appState: jest.SpyInstance;
let back: jest.SpyInstance;
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
  appState = jest
    .spyOn(AppState, 'addEventListener')
    .mockReturnValue({ remove: jest.fn() });
  back = jest
    .spyOn(BackHandler, 'addEventListener')
    .mockReturnValue({ remove: jest.fn() });
});
afterEach(() => {
  announce.mockRestore();
  appState.mockRestore();
  back.mockRestore();
  jest.useRealTimers();
});

function hover(key: string) {
  const calls = jest.mocked(useAnimatedReaction).mock.calls;
  const reaction = calls[calls.length - 1][1];
  reaction(key, '');
}

it('temporarily expands a collapsed hover target only after 600 ms and restores it on cancel', async () => {
  const move = jest.fn().mockResolvedValue(undefined);
  const { result } = await renderHook(() => useRoutineDrag(groups, move));
  await act(() => result.current.begin(source));
  await act(() => hover('group:ppl'));
  await act(() => jest.advanceTimersByTime(599));
  expect(
    result.current.rows.find((row) => row.key === 'group:ppl')?.group.expanded,
  ).toBe(false);
  await act(() => jest.advanceTimersByTime(1));
  expect(
    result.current.rows.find((row) => row.key === 'group:ppl')?.group.expanded,
  ).toBe(true);
  await act(() => result.current.cancel());
  expect(result.current.active).toBeNull();
  expect(
    result.current.rows.find((row) => row.key === 'group:ppl')?.group.expanded,
  ).toBe(false);
  expect(move).not.toHaveBeenCalled();
  expect(announce).toHaveBeenCalledWith('Moving Pull');
});

it('cancels hover expansion when the pointer leaves before its deadline', async () => {
  const { result } = await renderHook(() => useRoutineDrag(groups, jest.fn()));
  await act(() => result.current.begin(source));
  await act(() => hover('group:ppl'));
  await act(() => jest.advanceTimersByTime(500));
  await act(() => hover('routine:pull'));
  await act(() => jest.advanceTimersByTime(600));
  expect(
    result.current.rows.find((row) => row.key === 'group:ppl')?.group.expanded,
  ).toBe(false);
});

it('commits one successful destination and ignores repeated or cancelled finalizations', async () => {
  const move = jest.fn().mockResolvedValue(undefined);
  const { result } = await renderHook(() => useRoutineDrag(groups, move));
  await act(() => result.current.begin(source));
  await act(() => result.current.finish(true, 'group:ppl', true));
  expect(move).toHaveBeenCalledWith('pull', 'ppl', 0);
  expect(result.current.active).toBeNull();
  await act(() => result.current.finish(true, 'group:ppl', true));
  expect(move).toHaveBeenCalledTimes(1);
  await act(() => result.current.begin(source));
  await act(() => result.current.finish(false, 'group:ppl', true));
  expect(move).toHaveBeenCalledTimes(1);
});

it('clears drag feedback on failed persistence without changing committed groups', async () => {
  const move = jest.fn().mockRejectedValue(new Error('Disk full'));
  const { result } = await renderHook(() => useRoutineDrag(groups, move));
  await act(() => result.current.begin(source));
  await act(() => result.current.finish(true, 'group:ppl', false));
  expect(result.current.active).toBeNull();
  expect(result.current.rows.map((row) => row.key)).toEqual([
    'group:default',
    'routine:pull',
    'group:ppl',
  ]);
  expect(groups[0].routines).toEqual([source]);
});

it('cancels an interrupted drag on backgrounding or Android Back', async () => {
  const move = jest.fn();
  const { result } = await renderHook(() => useRoutineDrag(groups, move));
  await act(() => result.current.begin(source));
  await act(() => appState.mock.calls[0][1]('inactive'));
  expect(result.current.active).toBeNull();
  await act(() => result.current.begin(source));
  const callback = back.mock.calls[back.mock.calls.length - 1][1];
  await act(() => expect(callback()).toBe(true));
  expect(result.current.active).toBeNull();
  expect(move).not.toHaveBeenCalled();
});
