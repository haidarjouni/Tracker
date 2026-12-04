import { Feather } from '@expo/vector-icons';
import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated from 'react-native-reanimated';
import { usePress } from '@/motion/usePress';
import { colors, radiusDp } from '@/theme/tokens';

type Props = {
  label: string;
  // Second line under the label (backup rows); makes the row two-line.
  description?: string;
  // Trailing value; a node so callers can crossfade it.
  value?: ReactNode;
  // Measured text of the value, to decide one line vs two.
  valueText?: string;
  // false: the row acts at once and opens nothing (the 20 dp slot stays, empty).
  chevron?: boolean;
  // Its work runs: spinner in the trailing slot after 200 ms, presses ignored.
  busy?: boolean;
  // Blocked by another running operation: presses ignored, no colour change.
  disabled?: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

// List row, Settings variant (DESIGN.md §5.14): inset radius-sm shape, value + chevron, two lines when they
// no longer fit side by side.
export function SettingsRow({
  label,
  description,
  value,
  valueText = '',
  chevron = true,
  busy = false,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  ref,
}: Props) {
  const c = colors[useScheme()];
  const idle = !busy && !disabled;
  const { onPressIn, onPressOut, animatedStyle } = usePress({ scale: 'wide', morph: false, disabled: !idle });
  const [row, setRow] = useState(0);
  const [need, setNeed] = useState(0);
  // label + 16 gap + value + 8 + chevron 20, inside 8 dp padding each side
  const twoLine = !!description || (row > 0 && need > row - 16);

  // DESIGN.md §5.16 threshold: short work never flashes a spinner. No fade (§4.9).
  const [spinner, setSpinner] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSpinner(true), 200);
    return () => {
      clearTimeout(t);
      setSpinner(false);
    };
  }, [busy]);

  return (
    <Animated.View style={[{ borderRadius: radiusDp.sm, overflow: 'hidden' }, animatedStyle]} className="-mx-2">
      <Pressable
        ref={ref}
        role="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ busy, disabled }}
        // Not `disabled` while busy: TalkBack should hear busy on the running row, not disabled.
        disabled={disabled}
        onPress={() => !busy && onPress()}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        android_ripple={idle ? { color: `${c.text}1F` } : undefined}
        onLayout={(e) => setRow(e.nativeEvent.layout.width)}
        className={`flex-row items-center px-2 ${twoLine ? 'min-h-[72px] py-2' : 'min-h-[56px]'}`}
      >
        <View className={twoLine ? 'flex-1' : 'flex-1 flex-row items-center justify-between gap-x-4'}>
          <Text className="font-sans text-body font-normal text-text">{label}</Text>
          {description && <Text className="font-sans text-body-sm font-normal text-text-secondary">{description}</Text>}
          {value}
        </View>
        <View className="ml-2 h-5 w-5 items-center justify-center" importantForAccessibility="no-hide-descendants">
          {spinner ? (
            <ActivityIndicator testID="row-spinner" size={20} color={c['text-secondary']} />
          ) : (
            chevron && <Feather name="chevron-right" size={20} color={c['text-secondary']} />
          )}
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
