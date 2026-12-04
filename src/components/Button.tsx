import { useEffect, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { spring } from '@/motion/springs';
import { buttonHeight, usePress } from '@/motion/usePress';
import { colors, radiusDp } from '@/theme/tokens';

type Props = {
  variant: 'filled' | 'tonal' | 'text' | 'text-danger' | 'filled-danger';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  wide?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function Button({
  variant,
  label,
  onPress,
  disabled,
  busy,
  wide,
  accessibilityLabel,
  accessibilityHint,
  ref,
}: Props) {
  const c = colors[useScheme()];
  const filled = variant === 'filled' || variant === 'filled-danger' || variant === 'tonal';
  const idle = !disabled && !busy;
  const { onPressIn, onPressOut, animatedStyle } = usePress({
    scale: filled ? (wide ? 'wide' : 'compact') : 'none',
    morph: filled,
    disabled: !idle,
  });

  const [fill, text] =
    variant === 'filled'
      ? [c.accent, c['on-accent']]
      : variant === 'filled-danger'
        ? [c.danger, c['on-danger']]
        : variant === 'tonal'
          ? [c['surface-sunken'], c.text]
        : ['transparent', variant === 'text' ? c.text : c.danger];
  const offFill = filled ? c['surface-sunken'] : 'transparent';

  // 1 = enabled colours, 0 = disabled colours
  const on = useSharedValue(disabled ? 0 : 1);
  const spin = useSharedValue(0);
  useEffect(() => {
    on.value = withSpring(disabled ? 0 : 1, spring('effectsDefault'));
  }, [disabled, on]);
  useEffect(() => {
    spin.value = busy
      ? withDelay(200, withSpring(1, spring('effectsDefault')))
      : withSpring(0, spring('effectsFast'));
  }, [busy, spin]);

  const containerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [offFill, fill]),
  }));
  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(on.value, [0, 1], [c['text-disabled'], text]),
    // Out on effectsFast: the label leaves as soon as the spinner starts to come in
    opacity: 1 - spin.value,
  }));
  const spinnerStyle = useAnimatedStyle(() => ({ opacity: spin.value }));

  // Text variants have no container: the ripple is bounded to a radius-xs rect.
  const radiusStyle = filled ? undefined : { borderRadius: radiusDp.xs };

  return (
    <Animated.View
      className={wide ? 'self-stretch' : 'self-start'}
      style={[{ height: buttonHeight, overflow: 'hidden' }, radiusStyle, containerStyle, animatedStyle]}
    >
      <Pressable
        ref={ref}
        role="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !!disabled, busy: !!busy }}
        disabled={!idle}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        android_ripple={idle ? { color: `${c.text}1F` } : undefined}
        className={`h-12 items-center justify-center ${filled ? (variant === 'filled' ? 'px-6' : 'px-5') : 'px-3'}`}
      >
        {/* Label stays in layout while busy, so the width is locked */}
        <Animated.Text className="font-sans text-label font-semibold" style={labelStyle}>
          {label}
        </Animated.Text>
        <Animated.View className="absolute" style={spinnerStyle} pointerEvents="none">
          <ActivityIndicator size={20} color={text} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
