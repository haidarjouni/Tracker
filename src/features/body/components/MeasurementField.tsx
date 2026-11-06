import { useState } from 'react';
import {
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';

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
  const { fontScale } = useWindowDimensions();
  return (
    <View
      onLayout={onLayout}
      className="flex-row flex-wrap items-center justify-between gap-sp-2"
    >
      <Text className="min-w-[88px] flex-1 font-body-medium text-small text-foreground">
        {label}
      </Text>
      <View
        style={{ width: Math.min(200, 140 * fontScale), maxWidth: '100%' }}
        className={`min-h-[44px] flex-row items-center gap-sp-1 rounded-control border bg-surface-sunken px-sp-2 ${error ? 'border-error' : focused ? 'border-accent' : 'border-border-control'}`}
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
          className={`min-h-[44px] min-w-0 flex-1 py-[6px] font-body text-body ${disabled ? 'text-muted' : 'text-foreground'}`}
        />
        <Text
          accessible={false}
          className="shrink font-body text-small text-muted"
        >
          {unit}
        </Text>
      </View>
      {error && (
        <Text
          accessibilityRole="alert"
          className="w-full font-body text-small text-error"
        >
          {error}
        </Text>
      )}
    </View>
  );
}
