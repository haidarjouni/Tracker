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
    <View className="gap-compact rounded-card bg-surface-raised p-compact">
      <View className="flex-row items-start gap-sp-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open routine ${routine.name}`}
          accessibilityHint="Open routine details"
          disabled={disabled || organizing}
          accessibilityState={{ disabled: disabled || organizing }}
          onPress={onOpen}
          className="min-h-[44px] min-w-0 flex-1 gap-sp-2 rounded-control border border-transparent focus:border-accent active:bg-accent-soft"
        >
          <Text className="font-body-semibold text-body text-foreground">
            {routine.name}
          </Text>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="font-body text-small text-muted"
          >
            No exercises yet
          </Text>
        </Pressable>
        <IconButton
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
        <View className="flex-row flex-wrap gap-sp-2">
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
        </View>
      )}
    </View>
  );
});
