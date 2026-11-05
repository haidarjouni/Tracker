import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Keyboard, Platform, Pressable, Text, View } from 'react-native';

import { ActionButton } from '@/components/ui/ActionButton';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { useAppTheme } from '@/theme/AppThemeProvider';

import { dateLabel, dateObject, localDate, shiftDate } from '../model';

export function EditorDateControl({
  date,
  today,
  disabled,
  onChange,
}: {
  date: string;
  today: string;
  disabled: boolean;
  onChange: (date: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const { colors, mode } = useAppTheme();
  return (
    <View className="gap-sp-2">
      <View className="flex-row items-center gap-sp-1 rounded-control bg-surface-overlay">
        <IconButton
          icon="left"
          label="Previous day"
          disabled={disabled}
          onPress={() => onChange(shiftDate(date, -1))}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose date, ${date}`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => {
            Keyboard.dismiss();
            setOpen(true);
          }}
          className="min-h-[44px] min-w-0 flex-1 flex-row flex-wrap items-center justify-center gap-sp-2 rounded-control border border-transparent p-sp-2 focus:border-accent active:bg-accent-soft"
        >
          <Icon name="calendar" size={20} color={colors.muted} />
          <Text className="shrink text-center font-body-medium text-small text-foreground">
            {dateLabel(date, today)}
          </Text>
        </Pressable>
        <IconButton
          icon="right"
          label="Next day"
          disabled={disabled || date >= today}
          onPress={() => onChange(shiftDate(date, 1))}
        />
      </View>
      {date !== today && (
        <ActionButton
          title="Back to today"
          secondary
          disabled={disabled}
          onPress={() => onChange(today)}
        />
      )}
      {open && (
        <DateTimePicker
          value={dateObject(date)}
          maximumDate={dateObject(today)}
          mode="date"
          presentation="dialog"
          themeVariant={mode}
          accentColor={colors.accent}
          onDismiss={() => setOpen(false)}
          onValueChange={(_, value) => {
            setOpen(false);
            onChange(localDate(value));
          }}
        />
      )}
      {open && Platform.OS === 'ios' && (
        <ActionButton
          title="Close date picker"
          secondary
          onPress={() => setOpen(false)}
        />
      )}
    </View>
  );
}
