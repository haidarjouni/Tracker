import { Feather } from '@expo/vector-icons';
import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, Text, View, useColorScheme } from 'react-native';
import Animated from 'react-native-reanimated';
import { usePress } from '@/motion/usePress';
import { colors, radiusDp } from '@/theme/tokens';

type Props = {
  label: string;
  // Trailing value; a node so callers can crossfade it.
  value: ReactNode;
  // Measured text of the value, to decide one line vs two.
  valueText: string;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

// List row, Settings variant (DESIGN.md §5.14): inset radius-sm shape, value + chevron, two lines when they
// no longer fit side by side.
export function SettingsRow({ label, value, valueText, accessibilityLabel, accessibilityHint, onPress, ref }: Props) {
  const c = colors[useColorScheme() ?? 'dark'];
  const { onPressIn, onPressOut, animatedStyle } = usePress({ scale: 'wide', morph: false });
  const [row, setRow] = useState(0);
  const [need, setNeed] = useState(0);
  // label + 16 gap + value + 8 + chevron 20, inside 8 dp padding each side
  const twoLine = row > 0 && need > row - 16;

  return (
    <Animated.View style={[{ borderRadius: radiusDp.sm, overflow: 'hidden' }, animatedStyle]} className="-mx-2">
      <Pressable
        ref={ref}
        role="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        android_ripple={{ color: `${c.text}1F` }}
        onLayout={(e) => setRow(e.nativeEvent.layout.width)}
        className={`flex-row items-center px-2 ${twoLine ? 'min-h-[72px] py-2' : 'min-h-[56px]'}`}
      >
        <View className={twoLine ? 'flex-1' : 'flex-1 flex-row items-center justify-between gap-x-4'}>
          <Text className="font-sans text-body font-normal text-text">{label}</Text>
          {value}
        </View>
        <View className="ml-2" importantForAccessibility="no-hide-descendants">
          <Feather name="chevron-right" size={20} color={c['text-secondary']} />
        </View>
      </Pressable>
      {/* Off-screen single-line measure of label + value, for the overflow rule. */}
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        className="absolute left-0 top-0 flex-row opacity-0"
        style={{ width: 10000 }}
      >
        <View className="flex-row gap-x-4" onLayout={(e) => setNeed(e.nativeEvent.layout.width + 8 + 20)}>
          <Text className="font-sans text-body font-normal">{label}</Text>
          <Text className="font-sans text-body font-normal" style={{ fontVariant: ['tabular-nums'] }}>
            {valueText}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}
