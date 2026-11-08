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
    <View className="min-h-12 flex-row items-center gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${group.name} (${group.routines.length})`}
        accessibilityState={{ expanded: group.expanded, disabled }}
        disabled={disabled}
        onPress={onToggle}
        className="min-h-12 min-w-0 flex-1 flex-row items-center gap-2 rounded-xl border border-transparent px-1 transition-colors duration-150 ease-out focus:border-accent active:bg-surface-overlay motion-reduce:transition-none"
      >
        <View
          className={`transition-transform duration-150 ease-out motion-reduce:transition-none ${group.expanded ? 'rotate-90' : 'rotate-0'}`}
        >
          <Icon name="right" color={colors.muted} size={12} />
        </View>
        <Text className="motion-colors min-w-0 flex-1 font-body text-base text-muted">
          {group.name} ({group.routines.length})
        </Text>
      </Pressable>
      {group.id !== null && (
        <IconButton
          plain
          icon="more"
          label={`Options for folder ${group.name}`}
          disabled={disabled}
          onPress={onMenu}
        />
      )}
    </View>
  );
}
