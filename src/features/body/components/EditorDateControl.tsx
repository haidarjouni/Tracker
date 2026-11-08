import { MotionView } from '@/components/ui/Motion';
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
    <MotionView transitionKey={date} className="gap-2">
      <View className="motion-colors flex-row items-center gap-1 rounded-xl bg-surface-overlay">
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
          className="min-h-12 min-w-0 flex-1 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-transparent p-2 transition-colors duration-150 ease-out focus:border-accent active:bg-accent-soft motion-reduce:transition-none"
        >
          <Icon name="calendar" size={20} color={colors.muted} />
          <Text className="motion-colors shrink text-center font-body-medium text-sm text-foreground">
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
    </MotionView>
  );
}
