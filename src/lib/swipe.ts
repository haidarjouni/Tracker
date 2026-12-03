import { motion } from '@/theme/tokens';

// Swipe-to-delete row math (DESIGN.md §5.22, constants §4.3). Worklets: Reanimated runs them on the
// UI thread, Jest as plain JS.

// Drag update: leftward only, clamped to the row width; arms at swipeArm, disarms below swipeDisarm.
export function swipeStep(translationX: number, width: number, armed: boolean): { x: number; armed: boolean } {
  'worklet';
  const x = Math.min(0, Math.max(-width, translationX));
  const d = -x;
  return { x, armed: armed ? d >= motion.swipeDisarm * width : d >= motion.swipeArm * width };
}

// Release: armed, or a leftward fling past swipeFlingMin, deletes. velocityX is the gesture's dp/s;
// the token is dp/ms.
export function swipeRelease(x: number, velocityX: number, width: number, armed: boolean): 'delete' | 'back' {
  'worklet';
  const fling = velocityX / 1000 <= -motion.swipeFling && -x >= motion.swipeFlingMin * width;
  return armed || fling ? 'delete' : 'back';
}
