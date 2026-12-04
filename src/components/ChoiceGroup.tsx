import type { Feather } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Text, View, type HostInstance, type LayoutRectangle } from 'react-native';
import { schemeValue } from '@/hooks/useScheme';
import Animated, {
  LinearTransition,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { mark } from '@/debug/perf';
import { spring } from '@/motion/springs';
import { usePress } from '@/motion/usePress';
import { usePicked } from './usePicked';
import { Icon } from '@/components/Icon';
import { RipplePressable } from '@/components/RipplePressable';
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
  // `origin` resolves to the item's centre in window coordinates (the theme reveal grows from it).
  onChange: (v: T, origin: () => Promise<{ x: number; y: number }>) => void;
  // The press itself, synchronous and before the one-frame-deferred `onChange` (UI-thread feedback that cannot wait for JS).
  onPick?: (v: T) => void;
  // The indicator jumps instead of sliding (a theme reveal covers the change, DESIGN.md §5.18).
  jump?: boolean;
  // false: no local pick; `onChange` runs inside the press and the indicator follows `value` (the theme reveal snapshots first).
  instant?: boolean;
};

const TOUCH = 48;
const { mass, stiffness, damping } = motion.springSpatialFast;
// Selected label changes width (Other date -> "Tue 24 Nov"): item and indicator move on the same spring.
const widthChange = LinearTransition.springify().mass(mass).stiffness(stiffness).damping(damping);

export function ChoiceGroup<T extends string>({ variant, label, items, value, onChange, onPick, jump, instant = true }: Props<T>) {
  const local = usePicked(value);
  const picked = instant ? local.picked : value;
  const visual = variant === 'hug' ? 32 : 40;
  const [layouts, setLayouts] = useState<Partial<Record<T, LayoutRectangle>>>({});
  // `fill` stacks vertically when a label no longer fits its equal share on one line (measured, §5.18).
  const [rowWidth, setRowWidth] = useState(0);
  const [labelWidths, setLabelWidths] = useState<Partial<Record<T, number>>>({});
  const share = (rowWidth - 8 * (items.length - 1)) / items.length;
  const widest = Math.max(0, ...items.map((i) => labelWidths[i.value] ?? 0));
  // 16 padding each side + 1 dp border each side
  const stacked = variant === 'fill' && rowWidth > 0 && widest + 34 > share;

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const w = useSharedValue(0);
  const shown = useSharedValue(0);

  const target = picked === null ? undefined : layouts[picked];
  useEffect(() => {
    if (!target) {
      shown.set(withSpring(0, spring('effectsFast')));
      return;
    }
    const top = target.y + (TOUCH - visual) / 2;
    const place = () => {
      'worklet';
      x.set(target.x);
      y.set(top);
      w.set(target.width);
    };
    if (shown.get() === 0) {
      // First selection: appear at the item, no slide.
      place();
      shown.set(withSpring(1, spring('effectsDefault')));
    } else if (jump) {
      place();
    } else if (y.get() !== top) {
      // Wrapped rows: never slide diagonally; fade out at the old item, in at the new one.
      shown.set(
        withSpring(0, spring('effectsFast'), () => {
          place();
          shown.set(withSpring(1, spring('effectsDefault')));
        }),
      );
    } else {
      x.set(withSpring(target.x, spring('spatialFast')));
      w.set(withSpring(target.width, spring('spatialFast')));
    }
  }, [target, visual, jump, x, y, w, shown]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
    width: w.get(),
  }));

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
      className={variant === 'hug' ? 'flex-row flex-wrap gap-x-2' : stacked ? 'gap-y-2' : 'flex-row gap-x-2'}
    >
      {variant === 'fill' && (
        // Natural one-line label widths, never shown.
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          className="absolute left-0 top-0 opacity-0"
          style={{ width: 10000 }}
        >
          {items.map((item) => (
            <View key={item.value} className="flex-row">
              <Text
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  setLabelWidths((prev) => (prev[item.value] === w ? prev : { ...prev, [item.value]: w }));
                }}
                className="font-sans text-label font-semibold"
              >
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      )}
      <Animated.View
        pointerEvents="none"
        className="absolute left-0 top-0 border border-accent-on-container bg-accent-container"
        style={[{ height: visual, borderRadius: radiusDp.xs }, indicatorStyle]}
      />
      {items.map((item) => (
        <ChoiceItem
          key={item.value}
          item={item}
          fill={variant === 'fill' && !stacked}
          visual={visual}
          selected={item.value === picked}
          onPress={(origin) => {
            mark(`choice:${item.label}`);
            onPick?.(item.value);
            if (instant) local.pick(item.value, () => onChange(item.value, origin));
            else onChange(item.value, origin);
          }}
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
  onPress: (origin: () => Promise<{ x: number; y: number }>) => void;
  onLayout: (l: LayoutRectangle) => void;
}) {
  const ref = useRef<HostInstance>(null);
  const origin = () =>
    new Promise<{ x: number; y: number }>((resolve) => {
      if (!ref.current) resolve({ x: 0, y: 0 });
      else ref.current.measureInWindow((x, y, w, h) => resolve({ x: x + w / 2, y: y + h / 2 }));
    });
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

  const labelColor = useAnimatedStyle(() => {
    const c = colors[schemeValue.get()];
    return { color: interpolateColor(sel.get(), [0, 1], [c['text-secondary'], c['on-accent-container']]) };
  });
  // Own outline, hidden while the indicator sits under this item; it morphs with the item.
  const outlineStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(outline.get(), [0, 1], ['transparent', colors[schemeValue.get()].outline]),
  }));

  return (
    <Animated.View
      layout={widthChange}
      onLayout={(e) => onLayout(e.nativeEvent.layout)}
      className={fill ? 'h-12 flex-1 justify-center' : 'h-12 justify-center'}
    >
      <Animated.View style={[{ height: visual, overflow: 'hidden', borderWidth: 1 }, outlineStyle, animatedStyle]}>
        <RipplePressable
          role="radio"
          accessibilityLabel={item.a11yLabel ?? item.label}
          accessibilityState={{ checked: selected }}
          ref={ref}
          onPress={() => onPress(origin)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          hitSlop={{ top: (TOUCH - visual) / 2, bottom: (TOUCH - visual) / 2 }}
          className="h-full flex-row items-center justify-center gap-x-2 px-4"
        >
          {item.icon && <Icon name={item.icon} size={16} color="text-secondary" />}
          <Animated.Text className="font-sans text-label font-semibold" style={labelColor}>
            {item.label}
          </Animated.Text>
        </RipplePressable>
      </Animated.View>
    </Animated.View>
  );
}
