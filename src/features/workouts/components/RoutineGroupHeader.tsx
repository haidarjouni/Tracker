import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { useAppTheme } from '@/theme/AppThemeProvider';
import type { RoutineGroup } from '../types';

export function RoutineGroupHeader({
  group,
  disabled,
  onToggle,
  onMenu,
}: {
  group: RoutineGroup;
  disabled: boolean;
  onToggle: () => void;
  onMenu: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View className="min-h-[44px] flex-row items-center gap-sp-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${group.name} (${group.routines.length})`}
        accessibilityState={{ expanded: group.expanded, disabled }}
        disabled={disabled}
        onPress={onToggle}
        className="min-h-[44px] min-w-0 flex-1 flex-row items-center gap-sp-2 rounded-control border border-transparent px-sp-1 focus:border-accent active:bg-surface-overlay"
      >
        <Icon
          name={group.expanded ? 'down' : 'right'}
          color={colors.muted}
          size={20}
        />
        <Text className="min-w-0 flex-1 font-body-semibold text-h4 text-foreground">
          {group.name} ({group.routines.length})
        </Text>
      </Pressable>
      {group.id !== null && (
        <IconButton
          icon="more"
          label={`Options for folder ${group.name}`}
          disabled={disabled}
          onPress={onMenu}
        />
      )}
    </View>
  );
}
