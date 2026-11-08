import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useAppTheme } from '@/theme/AppThemeProvider';
import { hitTest } from '../dragGeometry';
import type { useRoutineDrag } from '../useRoutineDrag';
import { RoutineCard } from './RoutineCard';

type Drag = ReturnType<typeof useRoutineDrag>;

export function RoutineDragSource({
  id,
  drag,
  children,
}: {
  id: string;
  drag: Drag;
  children: ReactNode;
}) {
  const { source } = drag;
  const style = useAnimatedStyle(() => ({
    opacity: source.value === id ? 0.3 : 1,
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function DragFeedback({ drag }: { drag: Drag }) {
  const { colors } = useAppTheme();
  const { source, pointer, bounds, grabOffset, frames, offset, rows } = drag;
  const groupKeys = rows
    .filter((row) => row.type === 'group')
    .map((row) => row.key);
  const floating = useAnimatedStyle(() => ({
    opacity: source.value ? 0.9 : 0,
    transform: [
      { translateY: pointer.value.y - bounds.value.y - grabOffset.value },
    ],
  }));
  const marker = useAnimatedStyle(() => {
    const target = hitTest(
      frames.value,
      pointer.value.y - bounds.value.y + offset.value,
    );
    const frame =
      target && frames.value.find((item) => item.key === target.key);
    const y =
      target && frame && groupKeys.includes(target.key)
        ? frame.y + frame.height
        : (target?.lineY ?? 0);
    return {
      opacity: source.value && target ? 1 : 0,
      transform: [{ translateY: y - offset.value }],
    };
  });
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 16,
            right: 16,
            height: 3,
            backgroundColor: colors.accent,
          },
          marker,
        ]}
      />
      {drag.active && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 16,
              right: 16,
              borderWidth: 2,
              borderColor: colors.accent,
              borderRadius: 16,
            },
            floating,
          ]}
        >
          <RoutineCard
            routine={drag.active}
            organizing={false}
            disabled
            first
            last
            onOpen={() => {}}
            onMenu={() => {}}
            onMoveUp={() => {}}
            onMoveDown={() => {}}
            onMoveFolder={() => {}}
          />
        </Animated.View>
      )}
    </View>
  );
}

export function RoutineDragSurface({
  drag,
  enabled,
  children,
}: {
  drag: Drag;
  enabled: boolean;
  children: ReactNode;
}) {
  const {
    source,
    pointer,
    grabOffset,
    begin,
    finish,
    frames,
    candidates,
    bounds,
    offset,
    viewport: viewportRef,
    measureViewport,
  } = drag;
  // The gesture owner stays mounted when the source card scrolls out of the render window.
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(enabled)
        .activateAfterLongPress(350)
        .onStart((event) => {
          const box = bounds.value;
          const y = event.absoluteY - box.y + offset.value;
          const target = hitTest(frames.value, y);
          const candidate = candidates.value.find(
            (item) => item.key === target?.key,
          );
          const frame = frames.value.find((item) => item.key === target?.key);
          if (!candidate || !frame || y < frame.y || y > frame.y + frame.height)
            return;
          source.set(candidate.routine.id);
          pointer.set({ x: event.absoluteX, y: event.absoluteY });
          grabOffset.set(y - frame.y);
          scheduleOnRN(begin, candidate.routine);
        })
        .onUpdate((event) => {
          if (source.value)
            pointer.set({ x: event.absoluteX, y: event.absoluteY });
        })
        .onFinalize((_event, success) => {
          if (!source.value) return;
          const box = bounds.value;
          const inside =
            pointer.value.x >= box.x &&
            pointer.value.x <= box.x + box.width &&
            pointer.value.y >= box.y &&
            pointer.value.y <= box.y + box.height;
          const target = hitTest(
            frames.value,
            pointer.value.y - box.y + offset.value,
          );
          source.set('');
          scheduleOnRN(
            finish,
            success && inside,
            target?.key ?? '',
            target?.after ?? false,
          );
        }),
    [
      enabled,
      source,
      pointer,
      grabOffset,
      begin,
      finish,
      frames,
      candidates,
      bounds,
      offset,
    ],
  );
  return (
    <GestureDetector gesture={gesture}>
      <View
        ref={viewportRef}
        collapsable={false}
        onLayout={measureViewport}
        style={{ flex: 1, maxWidth: 640, width: '100%', alignSelf: 'center' }}
      >
        {children}
        <DragFeedback drag={drag} />
      </View>
    </GestureDetector>
  );
}
