import type { ReactNode } from 'react';
import { View } from 'react-native';
import { schemeValue } from '@/hooks/useScheme';
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spring } from '@/motion/springs';
import { colors } from '@/theme/tokens';

type Props = { scrolled: SharedValue<boolean>; leading: ReactNode; trailing?: ReactNode };

// Small top app bar (DESIGN.md §5.3): bg at rest, surface once the content scrolls.
export function TopAppBar({ scrolled, leading, trailing }: Props) {
  const { top } = useSafeAreaInsets();
  const fill = useDerivedValue(() => withSpring(scrolled.get() ? 1 : 0, spring('effectsDefault')));
  const style = useAnimatedStyle(() => {
    const c = colors[schemeValue.get()];
    return { backgroundColor: interpolateColor(fill.get(), [0, 1], [c.bg, c.surface]) };
  });

  return (
    <Animated.View style={[{ paddingTop: top }, style]}>
      <View className="min-h-16 flex-row items-center justify-between pl-4 pr-1">
        {leading}
        {trailing}
      </View>
    </Animated.View>
  );
}
