import { useEffect, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, type Pressable } from 'react-native';
import { schemeValue } from '@/hooks/useScheme';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { spring } from '@/motion/springs';
import { buttonHeight, usePress } from '@/motion/usePress';
import { RipplePressable } from '@/components/RipplePressable';
import { colors, radiusDp, type ColorToken } from '@/theme/tokens';

// Spinner colour per variant, the label's enabled colour (ActivityIndicator takes `color` from a class).
const SPINNER = {
  filled: 'text-accent-on',
  'filled-danger': 'text-danger-on',
  tonal: 'text-text',
  text: 'text-text',
  'text-danger': 'text-danger',
};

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
  const filled = variant === 'filled' || variant === 'filled-danger' || variant === 'tonal';
  const idle = !disabled && !busy;
  const { onPressIn, onPressOut, animatedStyle } = usePress({
    scale: filled ? (wide ? 'wide' : 'compact') : 'none',
    morph: filled,
    disabled: !idle,
  });

  // Token names; the worklets pick the scheme's colours (null: transparent).
  const [fill, text]: [ColorToken | null, ColorToken] =
    variant === 'filled'
      ? ['accent', 'on-accent']
      : variant === 'filled-danger'
        ? ['danger', 'on-danger']
        : variant === 'tonal'
          ? ['surface-sunken', 'text']
        : [null, variant === 'text' ? 'text' : 'danger'];
  const offFill: ColorToken | null = filled ? 'surface-sunken' : null;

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

  const containerStyle = useAnimatedStyle(() => {
    const c = colors[schemeValue.get()];
    return {
      backgroundColor: interpolateColor(on.value, [0, 1], [offFill ? c[offFill] : 'transparent', fill ? c[fill] : 'transparent']),
    };
  });
  const labelStyle = useAnimatedStyle(() => {
    const c = colors[schemeValue.get()];
    return {
      color: interpolateColor(on.value, [0, 1], [c['text-disabled'], c[text]]),
      // Out on effectsFast: the label leaves as soon as the spinner starts to come in
      opacity: 1 - spin.value,
    };
  });
  const spinnerStyle = useAnimatedStyle(() => ({ opacity: spin.value }));

  // Text variants have no container: the ripple is bounded to a radius-xs rect.
  const radiusStyle = filled ? undefined : { borderRadius: radiusDp.xs };

  return (
    <Animated.View
      className={wide ? 'self-stretch' : 'self-start'}
      style={[{ height: buttonHeight, overflow: 'hidden' }, radiusStyle, containerStyle, animatedStyle]}
    >
      <RipplePressable
        ref={ref}
        role="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !!disabled, busy: !!busy }}
        disabled={!idle}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        ripple={idle ? 'text' : null}
        className={`h-12 items-center justify-center ${filled ? (variant === 'filled' ? 'px-6' : 'px-5') : 'px-3'}`}
      >
        {/* Label stays in layout while busy, so the width is locked */}
        <Animated.Text className="font-sans text-label font-semibold" style={labelStyle}>
          {label}
        </Animated.Text>
        <Animated.View className="absolute" style={spinnerStyle} pointerEvents="none">
          <ActivityIndicator size={20} className={SPINNER[variant]} />
        </Animated.View>
      </RipplePressable>
    </Animated.View>
  );
}
