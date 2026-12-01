import { Feather } from '@expo/vector-icons';
import { useEffect, useState, type ComponentProps } from 'react';
import { Pressable, View, useColorScheme, type LayoutRectangle } from 'react-native';
import Animated, {
  LinearTransition,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { spring } from '@/motion/springs';
import { usePress } from '@/motion/usePress';
import { colors, motion, radiusDp } from '@/theme/tokens';

type Item<T extends string> = {
  value: T;
  label: string;
  a11yLabel?: string;
  icon?: ComponentProps<typeof Feather>['name'];
};

type Props<T extends string> = {
  variant: 'hug' | 'fill';
  label: string;
  items: Item<T>[];
  value: T | null;
  onChange: (v: T) => void;
};

const TOUCH = 48;
const { mass, stiffness, damping } = motion.springSpatialFast;
// Selected label changes width (Other date -> "Tue 24 Nov"): item and indicator move on the same spring.
const widthChange = LinearTransition.springify().mass(mass).stiffness(stiffness).damping(damping);

export function ChoiceGroup<T extends string>({ variant, label, items, value, onChange }: Props<T>) {
  const c = colors[useColorScheme() ?? 'dark'];
  const visual = variant === 'hug' ? 32 : 40;
  const [layouts, setLayouts] = useState<Partial<Record<T, LayoutRectangle>>>({});

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const w = useSharedValue(0);
  const shown = useSharedValue(0);

  const target = value === null ? undefined : layouts[value];
  useEffect(() => {
    if (!target) {
      shown.set(withSpring(0, spring('effectsFast')));
      return;
    }
    const top = target.y + (TOUCH - visual) / 2;
    const jump = () => {
      'worklet';
      x.set(target.x);
      y.set(top);
      w.set(target.width);
    };
    if (shown.get() === 0) {
      // First selection: appear at the item, no slide.
      jump();
      shown.set(withSpring(1, spring('effectsDefault')));
    } else if (y.get() !== top) {
      // Wrapped rows: never slide diagonally; fade out at the old item, in at the new one.
      shown.set(
        withSpring(0, spring('effectsFast'), () => {
          jump();
          shown.set(withSpring(1, spring('effectsDefault')));
        }),
      );
    } else {
      x.set(withSpring(target.x, spring('spatialFast')));
      w.set(withSpring(target.width, spring('spatialFast')));
    }
  }, [target, visual, x, y, w, shown]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
    width: w.get(),
  }));

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className={variant === 'hug' ? 'flex-row flex-wrap gap-x-2' : 'flex-row gap-x-2'}
    >
      <Animated.View
        pointerEvents="none"
        className="absolute left-0 top-0 border bg-accent-container"
        style={[
          { height: visual, borderRadius: radiusDp.xs, borderColor: c['on-accent-container'] },
          indicatorStyle,
        ]}
      />
      {items.map((item) => (
        <ChoiceItem
          key={item.value}
          item={item}
          fill={variant === 'fill'}
          visual={visual}
          selected={item.value === value}
          onPress={() => onChange(item.value)}
          onLayout={(l) => setLayouts((prev) => ({ ...prev, [item.value]: l }))}
        />
      ))}
    </View>
  );
}

function ChoiceItem<T extends string>({
  item,
  fill,
  visual,
  selected,
  onPress,
  onLayout,
}: {
  item: Item<T>;
  fill: boolean;
  visual: number;
  selected: boolean;
  onPress: () => void;
  onLayout: (l: LayoutRectangle) => void;
}) {
  const c = colors[useColorScheme() ?? 'dark'];
  const { onPressIn, onPressOut, animatedStyle } = usePress({
    scale: 'compact',
    morph: true,
    restRadius: visual / 2,
  });
  const sel = useSharedValue(selected ? 1 : 0);
  const outline = useSharedValue(selected ? 0 : 1);
  useEffect(() => {
    sel.set(withSpring(selected ? 1 : 0, spring('effectsDefault')));
    outline.set(withSpring(selected ? 0 : 1, spring(selected ? 'effectsFast' : 'effectsDefault')));
  }, [selected, sel, outline]);

  const labelColor = useAnimatedStyle(() => ({
    color: interpolateColor(sel.get(), [0, 1], [c['text-secondary'], c['on-accent-container']]),
  }));
  // Own outline, hidden while the indicator sits under this item; it morphs with the item.
  const outlineStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(outline.get(), [0, 1], ['transparent', c.outline]),
  }));

  return (
    <Animated.View
      layout={widthChange}
      onLayout={(e) => onLayout(e.nativeEvent.layout)}
      className={fill ? 'h-12 flex-1 justify-center' : 'h-12 justify-center'}
    >
      <Animated.View style={[{ height: visual, overflow: 'hidden', borderWidth: 1 }, outlineStyle, animatedStyle]}>
        <Pressable
          role="radio"
          accessibilityLabel={item.a11yLabel ?? item.label}
          accessibilityState={{ checked: selected }}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          android_ripple={{ color: `${c.text}1F` }}
          hitSlop={{ top: (TOUCH - visual) / 2, bottom: (TOUCH - visual) / 2 }}
          className="h-full flex-row items-center justify-center gap-x-2 px-4"
        >
          {item.icon && <Feather name={item.icon} size={16} color={c['text-secondary']} />}
          <Animated.Text className="font-sans text-label font-semibold" style={labelColor}>
            {item.label}
          </Animated.Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}
