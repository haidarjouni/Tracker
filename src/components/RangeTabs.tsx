import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { mark } from '@/debug/perf';
import { spring } from '@/motion/springs';
import { colors } from '@/theme/tokens';
import { usePicked } from './usePicked';

type Item<T extends string> = { value: T; label: string; a11yLabel?: string };

type Props<T extends string> = {
  items: Item<T>[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel: string;
};

const VISUAL = 40;
const TOUCH = 48;

// Segmented mode switch with a neutral sliding thumb (DESIGN.md §5.7). Segments are equal, so the thumb's place is index × width.
export function RangeTabs<T extends string>({ items, value, onChange, accessibilityLabel }: Props<T>) {
  const scheme = useScheme();
  const c = colors[scheme];
  const [trackWidth, setTrackWidth] = useState(0);
  const segment = trackWidth / items.length;
  const { picked, pick } = usePicked(value);
  const index = Math.max(0, items.findIndex((i) => i.value === picked));

  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const placed = useSharedValue(false);
  useEffect(() => {
    if (segment === 0) return;
    if (!placed.get()) {
      // First layout: the thumb is already there, no slide.
      x.set(index * segment);
      placed.set(true);
    } else {
      x.set(withSpring(index * segment, spring('spatialFast')));
    }
    w.set(segment);
  }, [index, segment, x, w, placed]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }], width: w.get() }));

  return (
    <View
      role="tablist"
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      className="flex-row rounded-full bg-surface-sunken"
      style={{ height: VISUAL, marginVertical: (TOUCH - VISUAL) / 2 }}
    >
      <Animated.View
        pointerEvents="none"
        className="absolute left-0 top-0 rounded-full bg-surface"
        // Light thumb border is text-secondary, not outline: outline is 2.6:1 on the track (DESIGN.md §5.7).
        style={[{ height: VISUAL }, scheme === 'light' && { borderWidth: 1, borderColor: c['text-secondary'] }, thumb]}
      />
      {items.map((item) => {
        const selected = item.value === picked;
        return (
          <Pressable
            key={item.value}
            role="tab"
            accessibilityLabel={item.a11yLabel ?? item.label}
            accessibilityState={{ selected }}
            onPress={() => {
              mark(`tabs:${item.label}`);
              pick(item.value, () => onChange(item.value));
            }}
            android_ripple={{ color: `${c.text}1F`, borderless: false }}
            hitSlop={{ top: (TOUCH - VISUAL) / 2, bottom: (TOUCH - VISUAL) / 2 }}
            className="flex-1 items-center justify-center overflow-hidden rounded-full"
          >
            <Text
              className={`font-sans text-label font-semibold ${selected ? 'text-text' : 'text-text-secondary'}`}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
