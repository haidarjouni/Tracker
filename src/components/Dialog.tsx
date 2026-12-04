import { setStatusBarStyle } from 'expo-status-bar';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { BackHandler, Keyboard, StyleSheet, Text, View, type HostInstance } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '@/components/Button';
import { quickFade, spring } from '@/motion/springs';
import { colors } from '@/theme/tokens';
import { focusElement } from '@/ui/a11y';
import { setDialogOpen } from '@/ui/dialogOpen';
import * as PredictiveBack from '../../modules/predictive-back';

type Props = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  // Without a cancel label: alert variant, one action and Back = that action (DESIGN.md §5.12).
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  destructive?: boolean;
  busy?: boolean;
  // After the exit motion, when the dialog is gone.
  onClosed?: () => void;
};

export function Dialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive,
  busy,
  onClosed,
}: Props) {
  const scheme = useScheme();
  const c = colors[scheme];
  const reduced = useReducedMotion();
  const titleRef = useRef<HostInstance>(null);

  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const closed = useEffectEvent(() => onClosed?.());
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.95);
  useEffect(() => {
    if (open) {
      scale.set(reduced ? 1 : 0.95);
      opacity.set(reduced ? withTiming(1, quickFade) : withSpring(1, spring('effectsDefault')));
      if (!reduced) scale.set(withSpring(1, spring('spatialDefault')));
    } else {
      const done = (finished?: boolean) => {
        'worklet';
        if (!finished) return;
        scheduleOnRN(setMounted, false);
        scheduleOnRN(closed);
      };
      opacity.set(reduced ? withTiming(0, quickFade, done) : withSpring(0, spring('effectsFast'), done));
    }
  }, [open, reduced, opacity, scale]);

  useEffect(() => {
    if (open) focusElement(titleRef);
  }, [open, mounted]);

  // A sheet under an open dialog turns its predictive back off, so Back reaches the listener below.
  useEffect(() => {
    if (!open) return;
    // The IME window sits above any scrim; a decision dialog needs neither.
    Keyboard.dismiss();
    setDialogOpen(true);
    return () => setDialogOpen(false);
  }, [open]);

  // Back cancels the dialog only. On device Back arrives through the predictive back module (the
  // sheet below ignores it while a dialog is open); BackHandler is the fallback, registered after the
  // sheet's listener so it runs first.
  useEffect(() => {
    if (!open) return;
    // While busy the running work cannot be cancelled, so Back does nothing (DESIGN.md §5.12).
    const back = () => {
      if (!busy) (onCancel ?? onConfirm)();
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    if (!PredictiveBack.isAvailable) return () => sub.remove();
    const release = PredictiveBack.hold();
    const committed = PredictiveBack.addListener('onBackCommitted', back);
    return () => {
      sub.remove();
      committed?.remove();
      release();
    };
  }, [open, busy, onCancel, onConfirm]);

  // Light theme: two scrim layers behind the status bar need light icons (DESIGN.md §5.11 table).
  const light = scheme === 'light';
  useAnimatedReaction(
    () => opacity.get() > 0.5,
    (dark, prev) => {
      if (light && prev !== null && dark !== prev) scheduleOnRN(setStatusBarStyle, dark ? 'light' : 'auto');
    },
  );

  const scrimStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: scale.get() }] }));

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill} className="items-center justify-center px-6">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrimStyle]} />
      <Animated.View
        accessibilityViewIsModal
        className="w-full max-w-[560px] rounded-sheet bg-surface-raised p-6"
        style={[{ elevation: light ? 6 : 0 }, cardStyle]}
      >
        <Text ref={titleRef} role="heading" className="font-sans text-title-lg font-semibold text-text">
          {title}
        </Text>
        <Text className="mt-4 font-sans text-body-sm font-normal text-text-secondary">{body}</Text>
        <View className="mt-6 flex-row flex-wrap justify-end gap-2">
          {cancelLabel && onCancel && <Button variant="text" label={cancelLabel} onPress={onCancel} disabled={busy} />}
          <Button variant={destructive ? 'filled-danger' : 'text'} label={confirmLabel} onPress={onConfirm} busy={busy} />
        </View>
      </Animated.View>
    </View>
  );
}
