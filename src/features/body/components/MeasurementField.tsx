import { useState } from 'react';
import { Text, TextInput, View, type LayoutChangeEvent } from 'react-native';

import { useAppTheme } from '@/theme/AppThemeProvider';

export function MeasurementField({
  label,
  unit,
  value,
  onChange,
  error,
  disabled,
  hint,
  placeholder = '\u2014',
  onFocus,
  onLayout,
  onBlur,
}: {
  label: string;
  unit: string;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  disabled: boolean;
  hint?: string;
  placeholder?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const [focused, setFocused] = useState(false);
  const { colors } = useAppTheme();
  return (
    <View onLayout={onLayout} className="gap-2">
      <Text className="motion-colors font-body-medium text-base text-foreground">
        {label}
      </Text>
      <View
        className={`motion-colors min-h-14 flex-row items-center gap-2 rounded-xl border bg-surface-sunken px-4 ${error ? 'border-error' : focused ? 'border-accent' : 'border-border-control'}`}
      >
        <TextInput
          accessibilityLabel={`${label} (${unit})`}
          accessibilityHint={
            error ?? hint ?? 'Optional. Enter up to two decimal places.'
          }
          editable={!disabled}
          accessibilityState={{ disabled }}
          value={value}
          onChangeText={onChange}
          onFocus={() => {
            setFocused(true);
            onFocus?.();
          }}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          keyboardType="decimal-pad"
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          underlineColorAndroid="transparent"
          className={`motion-colors min-h-14 min-w-0 flex-1 py-3 font-body text-base ${disabled ? 'text-muted' : 'text-foreground'}`}
        />
        <Text
          accessible={false}
          className="motion-colors shrink font-body text-sm text-muted"
        >
          {unit}
        </Text>
      </View>
      {error && (
        <Text
          accessibilityRole="alert"
          className="motion-colors w-full font-body text-sm text-error"
        >
          {error}
        </Text>
      )}
    </View>
  );
}
