import { motion } from '@/theme/tokens';
import { LOCKUP_CENTER, LOCKUP_WIDTH, SYMBOL_CENTER } from './logoGeometry';

// dp per lockup unit of the native splash mark (89.479 dp ink height / 230.4 units), launch.md §3.2.
const NATIVE_SCALE = 0.388363;
// The splash image's ink sits this far above the window centre (the logo's optical lift), launch.md §3.1.
const NATIVE_LIFT = 1.41;
const GLYPHS = 7;

// What the intro does at launch (launch.md §8). Times are ms from the intro's first frame, except glyph delays.
export function launchPlan({ reducedMotion }: { reducedMotion: boolean }) {
  if (reducedMotion) return { play: false as const };
  return {
    play: true as const,
    hold: motion.launchHold,
    // relative to motion start
    glyphDelays: Array.from({ length: GLYPHS }, (_, i) => motion.launchGlyphDelay + i * motion.staggerEntrance),
    exitNotBefore: motion.launchExitNotBefore,
  };
}

// When the exit starts, from the first frame; `readyAt` is when the app became ready, null while it is not.
export function exitAt(readyAt: number | null) {
  return readyAt === null ? null : Math.max(motion.launchExitNotBefore, readyAt);
}

export function tapAction({ ready, exiting }: { ready: boolean; exiting: boolean }) {
  return ready && !exiting ? 'skip' : 'ignore';
}

// Origin (centre of the native mark's ink), native and final scale per lockup unit, final mark size
// relative to native, and the mark's x offset in the final pose.
export function launchGeometry(width: number, height: number) {
  const origin = { x: width / 2, y: height / 2 - NATIVE_LIFT };
  let m = motion.launchMarkScale;
  let kF = m * NATIVE_SCALE;
  // Narrow window: the lockup keeps its side margins.
  const room = width - 2 * motion.launchSideMargin;
  if (room < LOCKUP_WIDTH * kF) {
    kF = room / LOCKUP_WIDTH;
    m = kF / NATIVE_SCALE;
  }
  return { origin, kN: NATIVE_SCALE, kF, m, symbolX: (SYMBOL_CENTER.x - LOCKUP_CENTER.x) * kF };
}
