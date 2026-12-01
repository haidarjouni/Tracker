import { Image } from 'expo-image';
import type { ComponentRef, Ref } from 'react';
import { Pressable, View, useColorScheme } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/IconButton';
import { spring } from '@/motion/springs';
import { colors } from '@/theme/tokens';

const lockup = {
  dark: require('../../../assets/images/logo-horizontal-on-dark.png'),
  light: require('../../../assets/images/logo-horizontal-on-light.png'),
};
// PNG is 335 x 72 (3x); shown 24 dp tall.
const LOGO = { width: (335 / 72) * 24, height: 24 };

type Props = { onAdd: () => void; scrolled: SharedValue<boolean>; addRef?: Ref<ComponentRef<typeof Pressable>> };

export function TopAppBar({ onAdd, scrolled, addRef }: Props) {
  const scheme = useColorScheme() ?? 'dark';
  const c = colors[scheme];
  const { top } = useSafeAreaInsets();
  const fill = useDerivedValue(() => withSpring(scrolled.get() ? 1 : 0, spring('effectsDefault')));
  const style = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(fill.get(), [0, 1], [c.bg, c.surface]) }));

  return (
    <Animated.View style={[{ paddingTop: top }, style]}>
      <View className="h-16 flex-row items-center justify-between pl-4 pr-1">
        <View accessible accessibilityRole="header" accessibilityLabel="Tracker, dashboard">
          <Image source={lockup[scheme]} style={LOGO} contentFit="contain" accessibilityElementsHidden />
        </View>
        <IconButton ref={addRef} icon="plus" label="Log weight" onPress={onAdd} />
      </View>
    </Animated.View>
  );
}
