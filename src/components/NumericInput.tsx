import { useEffect, useState, type ComponentRef, type Ref } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring } from '@/motion/springs';
import { colors } from '@/theme/tokens';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  unit: string;
  accessibilityLabel: string;
  hint: string;
  invalid: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  keyboardType?: 'decimal-pad' | 'number-pad';
  onSubmitEditing?: () => void;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
};

export function NumericInput({
  value,
  onChangeText,
  placeholder,
  unit,
  accessibilityLabel,
  hint,
  invalid,
  autoFocus,
  maxLength = 5,
  keyboardType = 'decimal-pad',
  onSubmitEditing,
  inputRef,
}: Props) {
  const c = colors[useScheme()];
  const [focused, setFocused] = useState(false);
  // 0 = outline (rest), 1 = focus, 2 = danger
  const tone = useSharedValue(invalid ? 2 : 0);
  useEffect(() => {
    tone.set(withSpring(invalid ? 2 : focused ? 1 : 0, spring('effectsDefault')));
  }, [invalid, focused, tone]);
  const underline = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(tone.get(), [0, 1, 2], [c.outline, c.focus, c.danger]),
  }));

  return (
    <View className="items-center">
      <View className="flex-row items-baseline justify-center gap-x-2">
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c['text-secondary']}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={hint}
          keyboardType={keyboardType}
          autoFocus={autoFocus}
          maxLength={maxLength}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          cursorColor={c.focus}
          selectionColor={c.focus}
          maxFontSizeMultiplier={1.3}
          className="p-0 text-center font-sans text-display-lg font-semibold text-text"
          style={{ fontVariant: ['tabular-nums'] }}
        />
        <Text
          className="font-sans text-title font-semibold text-text-secondary"
          importantForAccessibility="no"
        >
          {unit}
        </Text>
      </View>
      <Animated.View className="mt-1 h-0.5 w-40 rounded-full" style={underline} />
    </View>
  );
}
