import { MotionView } from '@/components/ui/Motion';
import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { IconButton } from '@/components/ui/IconButton';
import type { Routine } from '../types';

export const RoutineCard = memo(function RoutineCard({
  routine,
  organizing,
  disabled,
  first,
  last,
  onOpen,
  onMenu,
  onMoveUp,
  onMoveDown,
  onMoveFolder,
}: {
  routine: Routine;
  organizing: boolean;
  disabled: boolean;
  first: boolean;
  last: boolean;
  onOpen: () => void;
  onMenu: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onMoveFolder: () => void;
}) {
  return (
    <View className="motion-colors gap-4 rounded-2xl border border-border-default bg-background p-5">
      <View className="flex-row items-start gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open routine ${routine.name}`}
          accessibilityHint="Open routine details"
          disabled={disabled || organizing}
          accessibilityState={{ disabled: disabled || organizing }}
          onPress={onOpen}
          className="min-h-12 min-w-0 flex-1 gap-2 rounded-xl border border-transparent transition-colors duration-150 ease-out focus:border-accent active:bg-accent-soft motion-reduce:transition-none"
        >
          <Text className="motion-colors font-body-semibold text-lg text-foreground">
            {routine.name}
          </Text>
          <Text
            numberOfLines={2}
            ellipsizeMode="tail"
            className="motion-colors font-body text-sm text-muted"
          >
            No exercises yet
          </Text>
        </Pressable>
        <IconButton
          plain
          icon="more"
          label={`Options for ${routine.name}`}
          disabled={disabled || organizing}
          onPress={onMenu}
        />
      </View>
      <ActionButton
        title="Start Routine"
        accessibilityLabel={`Start Routine ${routine.name}`}
        disabled
        fullWidth
        onPress={() => {}}
      />
      {organizing && (
        <MotionView className="flex-row flex-wrap gap-2">
          <ActionButton
            title="Move Up"
            accessibilityLabel={`Move ${routine.name} up`}
            secondary
            disabled={disabled || first}
            onPress={onMoveUp}
          />
          <ActionButton
            title="Move Down"
            accessibilityLabel={`Move ${routine.name} down`}
            secondary
            disabled={disabled || last}
            onPress={onMoveDown}
          />
          <ActionButton
            title="Move to Folder"
            accessibilityLabel={`Move ${routine.name} to folder`}
            secondary
            disabled={disabled}
            onPress={onMoveFolder}
          />
        </MotionView>
      )}
    </View>
  );
});
