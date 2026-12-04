import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { spring } from '@/motion/springs';
import { colors, motion, radiusDp } from '@/theme/tokens';

export type SnackbarMessage = {
  id: number;
  text: string;
  // What TalkBack reads when it differs from the text ("52 waist measurements").
  spoken?: string;
  action?: { label: 'Undo'; a11yLabel: string; onPress(): void };
};

type Props = {
  message: SnackbarMessage | null;
  onHidden: (id: number) => void;
  delay: number;
  // Distance of its bottom edge from the window bottom; defaults to 16 above the system inset.
  bottom?: number;
};

export function Snackbar({ message, onHidden, delay, bottom }: Props) {
  const c = colors[useScheme()];
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();

  // The last message stays rendered while it fades out after `message` goes null.
  const [shown, setShown] = useState(message);
  if (message && message.id !== shown?.id) setShown(message);

  const id = message?.id;
  const opacity = useSharedValue(0);
  const ty = useSharedValue(8);
  useEffect(() => {
    if (id !== undefined) {
      // A new id replaces the current one at once.
      opacity.set(0);
      ty.set(8);
      opacity.set(withDelay(delay, withSpring(1, spring('effectsDefault'))));
      ty.set(withDelay(delay, withSpring(0, spring('spatialDefault'))));
    } else {
      opacity.set(
        withSpring(0, spring('effectsFast'), (done) => {
          if (done) scheduleOnRN(setShown, null);
        }),
      );
    }
  }, [id, delay, opacity, ty]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ translateY: ty.get() }] }));

  // Hold timer: Android's recommended timeout, paused while pressed, off with a screen reader.
  const hold = message?.action ? motion.snackbarHoldAction : motion.snackbarHold;
  const [armedId, setArmedId] = useState<number | null>(null);
  const [pressed, setPressed] = useState(false);
  const left = useRef<number | null>(null);
  useEffect(() => {
    if (id === undefined) return;
    let alive = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((sr) => (sr ? null : AccessibilityInfo.getRecommendedTimeoutMillis(hold)))
      .then((ms) => {
        if (!alive || ms === null) return;
        left.current = delay + ms;
        setArmedId(id);
      });
    return () => {
      alive = false;
    };
  }, [id, hold, delay]);

  const fire = useEffectEvent(() => {
    if (id !== undefined) onHidden(id);
  });
  const armed = id !== undefined && armedId === id;
  useEffect(() => {
    if (!armed || pressed || left.current === null) return;
    const start = Date.now();
    const timer = setTimeout(() => fire(), left.current);
    return () => {
      clearTimeout(timer);
      if (left.current !== null) left.current -= Date.now() - start;
    };
  }, [armed, pressed]);

  // Undo is one-shot: the snackbar exits first, then the action runs.
  const used = useRef<number | null>(null);
  const undo = () => {
    if (!shown?.action || used.current === shown.id) return;
    used.current = shown.id;
    onHidden(shown.id);
    shown.action.onPress();
  };

  if (!shown) return null;
  const stacked = fontScale >= 1.5;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-4 items-center"
      style={{ bottom: bottom ?? 16 + insets.bottom }}
    >
      <Animated.View
        accessibilityLiveRegion="polite"
        onTouchStart={() => setPressed(true)}
        onTouchEnd={() => setPressed(false)}
        onTouchCancel={() => setPressed(false)}
        className={`min-h-12 w-full max-w-[640px] rounded-sm bg-inverse-surface ${
          shown.action ? (stacked ? 'pb-1 pl-4 pr-2 pt-3.5' : 'flex-row items-center pl-4 pr-2') : 'px-4 py-3.5'
        }`}
        style={style}
      >
        <Text
          accessibilityLabel={shown.action ? `${shown.text}, Undo available.` : (shown.spoken ?? shown.text)}
          className={`font-sans text-body-sm font-normal text-inverse-text ${shown.action && !stacked ? 'flex-1 py-3.5' : ''}`}
        >
          {shown.text}
        </Text>
        {shown.action && (
          <Pressable
            role="button"
            accessibilityLabel={shown.action.a11yLabel}
            onPress={undo}
            android_ripple={{ color: `${c['inverse-text']}1F` }}
            style={{ borderRadius: radiusDp.xs, overflow: 'hidden' }}
            className={`h-12 justify-center px-3 ${stacked ? 'self-end' : ''}`}
          >
            <Text className="font-sans text-label font-semibold text-inverse-text">{shown.action.label}</Text>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}
