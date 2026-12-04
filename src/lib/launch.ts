import { motion } from '@/theme/tokens';

// dp per lockup unit of the native splash mark (89.479 dp ink height / 230.4 units), launch.md §3.2.
const NATIVE_SCALE = 0.388363;
// The splash image's ink sits this far above the window centre (the logo's optical lift), launch.md §3.1.
const NATIVE_LIFT = 1.41;
// Final stacked-lockup pose relative to the origin (launch.md §3.3): mark lift, wordmark offset, wordmark scale.
const LIFT = -30.2;
const WORD_Y = 43.62;
const WORD_SCALE = 0.233018;
const LOCKUP_INK_WIDTH = 205.37;
// Dot centre minus symbol centre, in lockup units.
const DOT_OFFSET = { x: 103.46, y: 19.43 };

// What the intro does at launch (launch.md §8). Times are ms from F0: 4 UI frames after the canvas reports a size, when the native splash is hidden and the motion starts together (go effect).
export function launchPlan({ reducedMotion }: { reducedMotion: boolean }) {
  if (reducedMotion) return { play: false as const };
  return {
    play: true as const,
    hold: motion.launchHold,
    barAt: motion.launchBarAt,
    strokeAt: motion.launchStrokeAt,
    strokeMs: motion.launchStroke,
    landAt: motion.launchStrokeAt + motion.launchStroke,
    rippleMs: motion.launchRipple,
    wordAt: motion.launchWordAt,
    exitNotBefore: motion.launchExitNotBefore,
  };
}

// When the exit starts, from F0; `readyAt` is when the app became ready, null while it is not.
export function exitAt(readyAt: number | null) {
  return readyAt === null ? null : Math.max(motion.launchExitNotBefore, readyAt);
}

export function tapAction({ ready, exiting }: { ready: boolean; exiting: boolean }) {
  return ready && !exiting ? 'skip' : 'ignore';
}

// Distance from a point to the farthest corner of a width x height window.
export function farCorner(width: number, height: number, c: { x: number; y: number }) {
  'worklet';
  return Math.max(Math.hypot(c.x, c.y), Math.hypot(width - c.x, c.y), Math.hypot(c.x, height - c.y), Math.hypot(width - c.x, height - c.y));
}

type MarkGeometry = { origin: { x: number; y: number }; kN: number; m: number; lift: number };

// Origin (centre of the native mark's ink), native scale per lockup unit, final mark size relative to native,
// the final mark lift and wordmark offset/scale, the dot's rest centre and the hole radius that clears the window.
export function launchGeometry(width: number, height: number) {
  const origin = { x: width / 2, y: height / 2 - NATIVE_LIFT };
  // Narrow window: the lockup keeps its side margins.
  const f = Math.min(1, Math.max(0, (width - 2 * motion.launchSideMargin) / LOCKUP_INK_WIDTH));
  const m = motion.launchMarkScale * f;
  const lift = LIFT * f;
  const geo = { origin, kN: NATIVE_SCALE, m, lift, wordY: WORD_Y * f, kWord: WORD_SCALE * f };
  const dotRest = dotCenter(geo, 1);
  return { ...geo, dotRest, holeTarget: farCorner(width, height, dotRest) + motion.revealOverscan };
}

// The dot's centre for mark progress p: 0 = native splash, 1 = final pose. Used by the ripple and the hole.
export function dotCenter(geo: MarkGeometry, p: number) {
  'worklet';
  const k = geo.kN * (1 - (1 - geo.m) * p);
  return { x: geo.origin.x + DOT_OFFSET.x * k, y: geo.origin.y + DOT_OFFSET.y * k + geo.lift * p };
}
