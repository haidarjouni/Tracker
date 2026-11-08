import { useFocusEffect } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  AccessibilityInfo,
  AppState,
  BackHandler,
  FlatList,
  View,
} from 'react-native';
import {
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  edgeScrollStep,
  hitTest,
  moveDestination,
  routineRows,
  type RowFrame,
  type RoutineRow,
} from './dragGeometry';
import type { Routine, RoutineGroup } from './types';

export function useRoutineDrag(
  groups: RoutineGroup[],
  onMove: (id: string, folderId: string | null, index: number) => Promise<void>,
) {
  const [active, setActive] = useState<Routine | null>(null);
  const [temporary, setTemporary] = useState<string[]>([]);
  const rows = useMemo(
    () =>
      routineRows(
        groups.map((group) => ({
          ...group,
          expanded: group.expanded || temporary.includes(group.id ?? 'default'),
        })),
      ),
    [groups, temporary],
  );
  const latest = useRef({ rows, onMove, active });
  useEffect(() => {
    latest.current = { rows, onMove, active };
  }, [rows, onMove, active]);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const list = useAnimatedRef<FlatList<RoutineRow>>();
  const viewport = useRef<ComponentRef<typeof View>>(null);
  const bounds = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
  const frames = useSharedValue<RowFrame[]>([]);
  const candidates = useSharedValue<{ key: string; routine: Routine }[]>([]);
  const offset = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const source = useSharedValue('');
  const pointer = useSharedValue({ x: 0, y: 0 });
  const grabOffset = useSharedValue(0);

  const clearHover = useCallback(() => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }, []);
  const cancel = useCallback(() => {
    clearHover();
    source.set('');
    latest.current.active = null;
    setActive(null);
    setTemporary([]);
  }, [clearHover, source]);
  const begin = useCallback((routine: Routine) => {
    latest.current.active = routine;
    setActive(routine);
    AccessibilityInfo.announceForAccessibility(`Moving ${routine.name}`);
  }, []);
  const hover = useCallback(
    (key: string) => {
      clearHover();
      const row = latest.current.rows.find((item) => item.key === key);
      if (!latest.current.active || row?.type !== 'group' || row.group.expanded)
        return;
      const folderKey = row.group.id ?? 'default';
      hoverTimer.current = setTimeout(() => {
        if (latest.current.active)
          setTemporary((current) =>
            current.includes(folderKey) ? current : [...current, folderKey],
          );
      }, 600);
    },
    [clearHover],
  );
  const finish = useCallback(
    (success: boolean, key: string, after: boolean) => {
      const routine = latest.current.active;
      const destination =
        routine && success
          ? moveDestination(latest.current.rows, key, after, routine.id)
          : null;
      cancel();
      if (routine && destination)
        void latest.current
          .onMove(routine.id, destination.folderId, destination.index)
          .catch(() => {
            // The data hook retains committed order and exposes its retryable error.
          });
    },
    [cancel],
  );
  const measureViewport = useCallback(() => {
    viewport.current?.measureInWindow((x, y, width, height) => {
      bounds.set({ x, y, width, height });
    });
  }, [bounds]);
  const recordFrame = useCallback(
    (key: string, y: number, height: number) => {
      const existing = frames.value.find((frame) => frame.key === key);
      if (existing?.y === y && existing.height === height) return;
      frames.set((current) => [
        ...current.filter((frame) => frame.key !== key),
        { key, y, height },
      ]);
    },
    [frames],
  );
  const removeFrame = useCallback(
    (key: string) => {
      frames.set((current) => current.filter((frame) => frame.key !== key));
    },
    [frames],
  );
  useEffect(() => {
    const keys = new Set(rows.map((row) => row.key));
    frames.set((current) => current.filter((frame) => keys.has(frame.key)));
    candidates.set(
      rows.flatMap((row) =>
        row.type === 'routine' ? [{ key: row.key, routine: row.routine }] : [],
      ),
    );
  }, [rows, frames, candidates]);
  useFocusEffect(useCallback(() => cancel, [cancel]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') cancel();
    });
    return () => {
      subscription.remove();
      clearHover();
    };
  }, [cancel, clearHover]);
  useEffect(() => {
    if (!active) return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        cancel();
        return true;
      },
    );
    return () => subscription.remove();
  }, [active, cancel]);

  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
  });
  useAnimatedReaction(
    () =>
      source.value
        ? (hitTest(
            frames.value,
            pointer.value.y - bounds.value.y + offset.value,
          )?.key ?? '')
        : '',
    (key, previous) => {
      if (key !== previous) scheduleOnRN(hover, key);
    },
  );
  useFrameCallback((frame) => {
    if (!source.value || bounds.value.height <= 0) return;
    const next = edgeScrollStep(
      pointer.value.y - bounds.value.y,
      bounds.value.height,
      offset.value,
      Math.max(0, contentHeight.value - bounds.value.height),
      frame.timeSincePreviousFrame ?? 16,
    );
    if (next !== offset.value) {
      offset.set(next);
      scrollTo(list, 0, next, false);
    }
  });
  return {
    rows,
    active,
    list,
    viewport,
    bounds,
    frames,
    candidates,
    offset,
    contentHeight,
    source,
    pointer,
    grabOffset,
    begin,
    finish,
    cancel,
    measureViewport,
    recordFrame,
    removeFrame,
    onScroll,
  };
}
