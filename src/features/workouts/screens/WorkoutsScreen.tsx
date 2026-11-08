import { MotionView } from '@/components/ui/Motion';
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
      className={`min-h-12 flex-1 flex-row items-center gap-3 rounded-2xl border border-transparent bg-surface-overlay px-3 py-2 transition-colors duration-150 ease-out focus:border-accent active:bg-accent-soft motion-reduce:transition-none ${disabled ? 'justify-start' : 'justify-center'}`}
    >
      <Icon name={icon} color={disabled ? colors.muted : colors.foreground} />
      <Text
        className={`motion-colors shrink font-body-medium text-base ${disabled ? 'text-muted' : 'text-foreground'}`}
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
    <MotionView
      transitionKey={`${organizing}:${data.loading}:${data.error}`}
      className="gap-5"
    >
      <View className="min-h-12 flex-row flex-wrap items-center justify-between gap-2">
        <Text
          accessibilityRole="header"
          className="motion-colors min-w-0 shrink font-heading-semibold text-3xl text-foreground"
        >
          Workout
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={organizing ? 'Done' : 'Organize'}
          accessibilityState={{ disabled, selected: organizing }}
          disabled={disabled}
          onPress={() => setOrganizing((value) => !value)}
          className="min-h-12 min-w-12 items-center justify-center rounded-xl border border-transparent px-2 transition-colors duration-150 ease-out focus:border-accent active:bg-accent-soft motion-reduce:transition-none"
        >
          <Text
            className={`motion-colors font-body-medium text-sm ${disabled ? 'text-muted' : 'text-accent-ink'}`}
          >
            {organizing ? 'Done' : 'Organize'}
          </Text>
        </Pressable>
      </View>
      <View className="flex-row">
        <WorkoutAction title="Start Empty Workout" icon="plus" disabled />
      </View>
      <View className="gap-3">
        <View className="min-h-12 flex-row items-center justify-between gap-2">
          <Text
            accessibilityRole="header"
            className="motion-colors min-w-0 flex-1 font-body-semibold text-xl text-foreground"
          >
            Routines
          </Text>
          <IconButton
            plain
            icon="folder"
            label="Create routine folder"
            disabled={disabled || organizing}
            onPress={() => setOverlay({ type: 'new-folder' })}
          />
        </View>
        <View className={stack ? 'gap-2' : 'flex-row gap-2'}>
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
        <Text className="motion-colors font-body text-sm text-muted">
          Workout logging coming later.
        </Text>
      </View>
      <SaveNotice />
      {data.loading && !data.groups.length && (
        <Text
          accessibilityRole="progressbar"
          className="motion-colors font-body text-sm text-muted"
        >
          Loading routines…
        </Text>
      )}
      {!!data.error && (
        <View className="gap-2">
          <Text
            accessibilityRole="alert"
            className="motion-colors font-body text-sm text-error"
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
    </MotionView>
  );
  return (
    <SafeAreaView
      className="motion-colors flex-1 bg-background"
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
