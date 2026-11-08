import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ui/ActionButton';
import { Icon, type IconName } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { SaveNotice, useSaveNotice } from '@/components/ui/SaveNotice';
import { useAppTheme } from '@/theme/AppThemeProvider';
import {
  RoutineDialogs,
  type RoutineOverlay,
} from '../components/RoutineDialogs';
import { RoutineList } from '../components/RoutineList';
import { useRoutines } from '../useRoutines';

function WorkoutAction({
  title,
  icon,
  disabled = false,
  onPress,
}: {
  title: string;
  icon: IconName;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={
        disabled && title === 'Start Empty Workout'
          ? 'Workout logging coming later'
          : undefined
      }
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-[52px] flex-1 flex-row items-center justify-center gap-sp-2 rounded-control border border-transparent bg-surface-overlay px-compact py-compact focus:border-accent active:bg-accent-soft"
    >
      <Icon name={icon} color={disabled ? colors.muted : colors.foreground} />
      <Text
        className={`shrink font-body-semibold text-body ${disabled ? 'text-muted' : 'text-foreground'}`}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export default function WorkoutsScreen() {
  const data = useRoutines();
  const { show } = useSaveNotice();
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 350 || fontScale > 1.3;
  const [organizing, setOrganizing] = useState(false);
  const [overlay, setOverlay] = useState<RoutineOverlay>(null);
  const disabled = data.loading || data.saving;
  const header = (
    <View className="gap-sp-3 pb-sp-2">
      <View className="min-h-[52px] flex-row items-center justify-center">
        <Text
          accessibilityRole="header"
          className="font-heading-semibold text-h1 text-foreground"
        >
          Workout
        </Text>
      </View>
      <View className="flex-row">
        <WorkoutAction title="Start Empty Workout" icon="plus" disabled />
      </View>
      <View className="gap-sp-2">
        <View
          className={
            stack
              ? 'gap-sp-1'
              : 'min-h-[44px] flex-row items-center justify-between gap-sp-2'
          }
        >
          <Text
            accessibilityRole="header"
            className="font-body-semibold text-h3 text-foreground"
          >
            Routines
          </Text>
          <View className="flex-row flex-wrap items-center justify-end gap-sp-2">
            <ActionButton
              title={organizing ? 'Done' : 'Organize'}
              secondary
              disabled={disabled}
              onPress={() => setOrganizing((value) => !value)}
            />
            <IconButton
              icon="folder"
              label="Create routine folder"
              disabled={disabled || organizing}
              onPress={() => setOverlay({ type: 'new-folder' })}
            />
          </View>
        </View>
        <View className={stack ? 'gap-sp-2' : 'flex-row gap-sp-2'}>
          <WorkoutAction
            title="New Routine"
            icon="clipboard"
            disabled={disabled || organizing}
            onPress={() => setOverlay({ type: 'new-routine' })}
          />
          <WorkoutAction
            title="Explore"
            icon="search"
            onPress={() => router.push('/exercises')}
          />
        </View>
        <Text className="font-body text-small text-muted">
          Workout logging coming later.
        </Text>
      </View>
      <SaveNotice />
      {data.loading && !data.groups.length && (
        <Text
          accessibilityRole="progressbar"
          className="font-body text-small text-muted"
        >
          Loading routines…
        </Text>
      )}
      {!!data.error && (
        <View className="gap-sp-2">
          <Text
            accessibilityRole="alert"
            className="font-body text-small text-error"
          >
            {data.error}
          </Text>
          <ActionButton
            title="Retry"
            secondary
            disabled={disabled}
            onPress={() => void data.reload()}
          />
        </View>
      )}
    </View>
  );
  return (
    <SafeAreaView
      className="flex-1 bg-background"
      edges={['top', 'left', 'right']}
    >
      <RoutineList
        groups={data.groups}
        organizing={organizing}
        disabled={disabled}
        header={header}
        onOpen={(routine) =>
          router.push({
            pathname: '/routines/[id]',
            params: { id: routine.id },
          })
        }
        onRoutineMenu={(routine) =>
          setOverlay({ type: 'routine-menu', routine })
        }
        onFolderMenu={(group) => setOverlay({ type: 'folder-menu', group })}
        onToggle={(group) => {
          void data.setExpanded(group.id, !group.expanded).catch(() => {});
        }}
        onMove={async (id, folderId, index) => {
          await data.moveRoutine(id, folderId, index);
          show('Routine moved.');
        }}
        onMoveFolder={(routine) => setOverlay({ type: 'move', routine })}
      />
      <RoutineDialogs overlay={overlay} setOverlay={setOverlay} data={data} />
    </SafeAreaView>
  );
}
