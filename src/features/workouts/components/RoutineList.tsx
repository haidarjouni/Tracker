import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { FlatList, Text, View, type FlatListProps } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import {
  layoutTransition,
  useReducedMotionPreference,
} from '@/components/ui/Motion';

import { type RoutineRow } from '../dragGeometry';
import type { Routine, RoutineGroup } from '../types';
import { useRoutineDrag } from '../useRoutineDrag';
import { RoutineCard } from './RoutineCard';
import { RoutineGroupHeader } from './RoutineGroupHeader';
import { RoutineDragSource, RoutineDragSurface } from './RoutineDragSurface';

type Drag = ReturnType<typeof useRoutineDrag>;
type CellProps = ComponentProps<
  NonNullable<FlatListProps<RoutineRow>['CellRendererComponent']>
>;
const MeasurementContext = createContext<
  (Pick<Drag, 'recordFrame' | 'removeFrame'> & { animate: boolean }) | null
>(null);
const AnimatedRoutineList = Animated.createAnimatedComponent(
  FlatList<RoutineRow>,
);

function RoutineCell({
  item,
  children,
  onLayout,
  style,
  onFocusCapture,
}: CellProps) {
  const measurements = useContext(MeasurementContext);
  const removeFrame = measurements?.removeFrame;
  useEffect(() => () => removeFrame?.(item.key), [item.key, removeFrame]);
  return (
    <Animated.View
      style={style}
      layout={measurements?.animate ? layoutTransition : undefined}
      onFocusCapture={onFocusCapture}
      onLayout={(event) => {
        onLayout?.(event);
        const { y, height } = event.nativeEvent.layout;
        measurements?.recordFrame(item.key, y, height);
      }}
    >
      {children}
    </Animated.View>
  );
}

export function RoutineList({
  groups,
  organizing,
  disabled,
  header,
  onOpen,
  onRoutineMenu,
  onFolderMenu,
  onToggle,
  onMove,
  onMoveFolder,
}: {
  groups: RoutineGroup[];
  organizing: boolean;
  disabled: boolean;
  header: ReactNode;
  onOpen: (routine: Routine) => void;
  onRoutineMenu: (routine: Routine) => void;
  onFolderMenu: (group: RoutineGroup) => void;
  onToggle: (group: RoutineGroup) => void;
  onMove: (id: string, folderId: string | null, index: number) => Promise<void>;
  onMoveFolder: (routine: Routine) => void;
}) {
  const drag = useRoutineDrag(groups, onMove);
  const reduced = useReducedMotionPreference();
  const {
    recordFrame,
    removeFrame,
    cancel,
    list: listRef,
    rows,
    active,
    onScroll,
    contentHeight,
  } = drag;
  const measurements = useMemo(
    () => ({ recordFrame, removeFrame, animate: !reduced && !active }),
    [recordFrame, removeFrame, reduced, active],
  );
  const blocked = disabled || !!active;
  useEffect(() => {
    if (organizing || disabled) cancel();
  }, [organizing, disabled, cancel]);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <RoutineDragSurface drag={drag} enabled={!organizing && !disabled}>
        <MeasurementContext.Provider value={measurements}>
          <AnimatedRoutineList
            ref={listRef}
            data={rows}
            keyExtractor={(row) => row.key}
            CellRendererComponent={RoutineCell}
            ListHeaderComponent={<View className="pb-2">{header}</View>}
            contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
            scrollEnabled={!active}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onContentSizeChange={(_width, height) => {
              contentHeight.set(height);
            }}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={12}
            windowSize={7}
            renderItem={({ item }) => {
              if (item.type === 'group')
                return (
                  <View className="pb-2 pt-6">
                    <RoutineGroupHeader
                      group={item.group}
                      disabled={blocked}
                      onToggle={() => onToggle(item.group)}
                      onMenu={() => onFolderMenu(item.group)}
                    />
                  </View>
                );
              if (item.type === 'empty')
                return (
                  <Text className="motion-colors min-h-12 px-3 py-3 font-body text-sm text-muted">
                    No routines yet
                  </Text>
                );
              const { routine, group } = item;
              const index = group.routines.findIndex(
                (entry) => entry.id === routine.id,
              );
              const move = (next: number) => {
                void onMove(routine.id, group.id, next).catch(() => {});
              };
              return (
                <View className="pb-4">
                  <RoutineDragSource id={routine.id} drag={drag}>
                    <RoutineCard
                      routine={routine}
                      organizing={organizing}
                      disabled={blocked}
                      first={index === 0}
                      last={index === group.routines.length - 1}
                      onOpen={() => onOpen(routine)}
                      onMenu={() => onRoutineMenu(routine)}
                      onMoveUp={() => move(index - 1)}
                      onMoveDown={() => move(index + 1)}
                      onMoveFolder={() => onMoveFolder(routine)}
                    />
                  </RoutineDragSource>
                </View>
              );
            }}
          />
        </MeasurementContext.Provider>
      </RoutineDragSurface>
    </GestureHandlerRootView>
  );
}
