import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { spring } from '@/motion/springs';
import { colors, stroke } from '@/theme/tokens';

type Props = {
  value: number;
  max: number;
  // false: jump to the new value (mount, resume, tab return never animate).
  animate?: boolean;
  delay?: number;
  // The full spoken sentence; TalkBack reads it as the bar's value text.
  accessibilityLabel: string;
};

const H = stroke.progress;

// Progress bar (DESIGN.md §5.15): track + round-capped fill, positive at or above max.
export function ProgressBar({ value, max, animate = false, delay = 0, accessibilityLabel }: Props) {
  const c = colors[useScheme()];
  const frac = Math.min(Math.max(value / max, 0), 1);
  const hit = value >= max ? 1 : 0;
  const [width, setWidth] = useState(0);

  const f = useSharedValue(frac);
  const h = useSharedValue(hit);
  useEffect(() => {
    f.set(animate ? withDelay(delay, withSpring(frac, spring('spatialSlow'))) : frac);
  }, [frac, animate, delay, f]);
  // The colour runs with the fill, not after it.
  useEffect(() => {
    h.set(animate ? withDelay(delay, withSpring(hit, spring('effectsDefault'))) : hit);
  }, [hit, animate, delay, h]);

  const data = c.data;
  const positive = c.positive;
  const fill = useAnimatedStyle(() => {
    const v = f.get();
    // Any value above 0 shows at least a round dot; 0 shows no fill.
    return {
      width: v > 0 ? Math.max(H, v * width) : 0,
      backgroundColor: interpolateColor(h.get(), [0, 1], [data, positive]),
    };
  });

  return (
    <View
      accessible
      role="progressbar"
      accessibilityValue={{ min: 0, max, now: Math.min(Math.max(value, 0), max), text: accessibilityLabel }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      className="w-full overflow-hidden rounded-full bg-surface-sunken"
      style={{ height: H }}
    >
      <Animated.View testID="progress-fill" className="h-full rounded-full" style={fill} />
    </View>
  );
}
