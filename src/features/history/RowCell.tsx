import { createContext, use, type ReactNode, type Ref } from 'react';
import type { HostInstance, LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeOut, LinearTransition, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { cellMotion, type Move, type RowMotionCause } from '@/lib/rowMotion';
import { fadeIn, fadeOut, heightChange } from '@/motion/transitions';
import { motion } from '@/theme/tokens';

// Set by History for the second after a delete or an Undo; null the rest of the time.
export const RowMotion = createContext<RowMotionCause | null>(null);

const enter = (m: Move | null) => (m ? fadeIn(m.delay) : undefined);
const exit = (m: Move | null) =>
  !m ? undefined : m.kind === 'quick' ? FadeOut.duration(motion.durQuick).reduceMotion(ReduceMotion.Never) : fadeOut(m.delay);
const move = (m: Move | null) =>
  !m
    ? undefined
    : m.kind === 'cut'
      ? LinearTransition.duration(1).delay(m.delay).reduceMotion(ReduceMotion.Never)
      : heightChange(m.delay);

// FlashList's cell (CellRendererComponent). FlashList lays cells out from JS, so a delete is one relayout:
// the layout transition moves the cells below on the UI thread, the exit animation fades the removed row.
export function RowCell({
  style,
  onLayout,
  children,
  ref,
}: {
  style?: StyleProp<ViewStyle>;
  onLayout?: (e: LayoutChangeEvent) => void;
  children?: ReactNode;
  ref?: Ref<HostInstance>;
}) {
  const plan = cellMotion(use(RowMotion), useReducedMotion());
  return (
    <Animated.View
      ref={ref}
      style={style}
      onLayout={onLayout}
      layout={move(plan.layout)}
      entering={enter(plan.entering)}
      exiting={exit(plan.exiting)}
    >
      {children}
    </Animated.View>
  );
}
