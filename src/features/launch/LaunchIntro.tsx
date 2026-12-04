import { Canvas, Circle, Fill, Group, Path, Skia, mixColors, type SkPath, type SkSize } from '@shopify/react-native-skia';
import { Component, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Appearance, AppState, Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { dotCenter, exitAt, farCorner, launchGeometry, launchPlan, tapAction } from '@/lib/launch';
import {
  BAR_STROKE,
  GLYPHS,
  MAIN_STROKE,
  SYMBOL_CENTER,
  SYMBOL_DOT,
  SYMBOL_HW,
  SYMBOL_STROKES,
  WORDMARK_CENTER,
  WORDMARK_HW,
  arcSegments,
  type Prim,
} from '@/lib/logoGeometry';
import { spring } from '@/motion/springs';
import { colors, motion } from '@/theme/tokens';
import { beginIntro, introExit, introFailed, introHandoff, onAppReady } from '@/ui/splash';

// The native splash follows the phone's theme, so the intro does too. Read when this module first evaluates,
// before PreferencesProvider applies the stored theme with Appearance.setColorScheme. Never re-read.
const splashScheme = Appearance.getColorScheme() === 'light' ? 'light' : 'dark';

// Once per JS context: a resume or a recreated Activity never replays it.
let played = false;

// UI frames to wait after the canvas reports a size before the native splash is hidden (launch.md §4.4).
// If a bare-background frame is ever seen at the handoff, raise it to 6. Never go back to androidWarmup.
const HANDOFF_FRAMES = 4;

const EASE_LAUNCH = Easing.bezier(motion.easeLaunch[0], motion.easeLaunch[1], motion.easeLaunch[2], motion.easeLaunch[3]);
const EASE_STANDARD = Easing.bezier(motion.easeStandard[0], motion.easeStandard[1], motion.easeStandard[2], motion.easeStandard[3]);

// One path from primitives; a contiguous run (the main stroke) continues the same contour, so it has one pen tip.
function buildPath(prims: Prim[], joined: boolean): SkPath {
  const b = Skia.PathBuilder.Make();
  prims.forEach((p, i) => {
    const fresh = !joined || i === 0;
    if (p.k === 'line') {
      if (fresh) b.moveTo(p.x1, p.y1);
      b.lineTo(p.x2, p.y2);
      return;
    }
    const oval = Skia.XYWHRect(p.cx - p.r, p.cy - p.r, 2 * p.r, 2 * p.r);
    arcSegments(p).forEach((a, j) => b.arcToOval(oval, a.from, a.sweep, fresh && j === 0));
  });
  return b.build();
}

function buildPaths() {
  return {
    guide: buildPath(SYMBOL_STROKES, false),
    bar: buildPath([BAR_STROKE], false),
    main: buildPath(MAIN_STROKE, true),
    word: buildPath(GLYPHS.flat(), false),
  };
}

function Intro({ plan, onDone }: { plan: Extract<ReturnType<typeof launchPlan>, { play: true }>; onDone: (done: boolean) => void }) {
  const c = colors[splashScheme];
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [go, setGo] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [paths] = useState(buildPaths);
  const started = useRef(false);
  const t0 = useRef(0);
  const ready = useRef(false);
  const out = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Animated values, all driven on the UI thread (launch.md §8.1).
  const p = useSharedValue(0);
  const g = useSharedValue(0);
  const gs = useSharedValue(0);
  const bar = useSharedValue(0);
  const main = useSharedValue(0);
  const lc = useSharedValue(0);
  const ls = useSharedValue(0);
  const rp = useSharedValue(0);
  const w = useSharedValue(0);
  const wr = useSharedValue(0);
  const h = useSharedValue(0);
  const canvasSize = useSharedValue<SkSize>({ width: 0, height: 0 });
  const frames = useSharedValue(0);

  const width = size?.w ?? 0;
  const height = size?.h ?? 0;
  const geo = launchGeometry(width, height);
  const { origin } = geo;

  // HANDOFF_FRAMES UI frames after the canvas has a size it has drawn: tell JS, which hides the native splash and
  // starts the motion together (a JS stall must never hide the splash onto a half-moved mark).
  const frame = useFrameCallback(() => {
    'worklet';
    if (canvasSize.get().width <= 0 || frames.get() >= HANDOFF_FRAMES) return;
    frames.set(frames.get() + 1);
    if (frames.get() === HANDOFF_FRAMES) scheduleOnRN(setGo, true);
  });

  const exit = () => {
    if (out.current) return;
    out.current = true;
    clearTimeout(timer.current);
    setExiting(true);
    h.set(withSpring(geo.holeTarget, spring('spatialSlow')));
    introExit();
  };
  const exitNow = useEffectEvent(() => exit());

  // No canvas frame within 500 ms of mounting (no layout, a stuck canvas): give up quietly. The native splash is
  // still up then, so the fallback is invisible.
  useEffect(() => {
    beginIntro();
    const watchdog = setTimeout(() => {
      if (!started.current) {
        introFailed();
        onDone(true);
      }
    }, 500);
    return () => {
      clearTimeout(watchdog);
      clearTimeout(timer.current);
      // Unmounted before the exit (Activity recreated, a boundary above us replaced the tree): hand the splash
      // and the Dashboard entrance back to the normal path. Safe to re-run: beginIntro is idempotent.
      if (!out.current) introFailed();
    };
  }, [onDone]);

  // F0: the canvas has drawn. Hide the native splash and start every motion on the UI thread, together.
  useEffect(() => {
    if (!go) return;
    frame.setActive(false);
    started.current = true;
    t0.current = performance.now();
    introHandoff();
    p.set(withDelay(plan.hold, withSpring(1, spring('spatialSlow'))));
    g.set(withDelay(plan.hold, withSpring(1, spring('effectsDefault'))));
    gs.set(withDelay(plan.hold, withSpring(1, spring('spatialDefault'))));
    bar.set(withDelay(plan.barAt, withSpring(1, spring('spatialDefault'))));
    main.set(withDelay(plan.strokeAt, withTiming(1, { duration: plan.strokeMs, easing: EASE_LAUNCH })));
    lc.set(withDelay(plan.landAt, withSpring(1, spring('effectsFast'))));
    ls.set(withDelay(plan.landAt, withSpring(1, spring('spatialFast'))));
    rp.set(withDelay(plan.landAt, withTiming(1, { duration: plan.rippleMs, easing: EASE_STANDARD })));
    w.set(withDelay(plan.wordAt, withSpring(1, spring('effectsDefault'))));
    wr.set(withDelay(plan.wordAt, withSpring(1, spring('spatialDefault'))));
    return onAppReady(() => {
      ready.current = true;
      const at = performance.now() - t0.current;
      timer.current = setTimeout(exitNow, (exitAt(at) ?? at) - at);
    });
  }, [go, frame, plan, p, g, gs, bar, main, lc, ls, rp, w, wr]);

  // Leaving the app after F0 jumps all motion to its end (before F0 nothing has started); coming back runs the exit if the app is ready.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (!started.current) return;
      if (s !== 'active') {
        for (const v of [p, g, gs, bar, main, lc, ls, rp, w, wr]) {
          cancelAnimation(v);
          v.set(1);
        }
      } else if (ready.current) exitNow();
    });
    return () => sub.remove();
  }, [p, g, gs, bar, main, lc, ls, rp, w, wr]);

  // The overlay goes on the first frame the hole has passed the farthest corner from the dot.
  useAnimatedReaction(
    () => h.get() > 0 && h.get() >= farCorner(width, height, dotCenter(geo, p.get())),
    (gone, prev) => {
      if (gone && !prev) scheduleOnRN(onDone, true);
    },
  );

  // Backstop for the frames before the canvas exists; transparent from the exit's first frame so the hole shows the app.
  const container = useAnimatedStyle(() => ({ backgroundColor: h.get() > 0 ? 'transparent' : c.bg }));

  const symbol = useDerivedValue(() => {
    const k = p.get();
    return [
      { translateX: origin.x },
      { translateY: origin.y + geo.lift * k },
      { scale: geo.kN * (1 - (1 - geo.m) * k) },
      { translateX: -SYMBOL_CENTER.x },
      { translateY: -SYMBOL_CENTER.y },
    ];
  });
  const word = useDerivedValue(() => [
    { translateX: origin.x },
    { translateY: origin.y + geo.wordY + motion.entranceRise * (1 - wr.get()) },
    { scale: geo.kWord },
    { translateX: -WORDMARK_CENTER.x },
    { translateY: -WORDMARK_CENTER.y },
  ]);

  // Colours are mixed toward bg, never faded with opacity, so overlapping strokes show no seams.
  const guideColor = useDerivedValue(() => mixColors(g.get(), c.text, mixColors(motion.launchGhost, c.bg, c.text)));
  const wordColor = useDerivedValue(() => mixColors(w.get(), c.bg, c.text));
  const barEnd = useDerivedValue(() => Math.min(bar.get(), 1));
  const mainEnd = useDerivedValue(() => Math.min(main.get(), 1));
  // A zero-length round cap would be a stray dot.
  const barShown = useDerivedValue(() => (bar.get() > 0.001 ? 1 : 0));
  const mainShown = useDerivedValue(() => (main.get() > 0.001 ? 1 : 0));
  // Before landing the dot greys and shrinks; from the first frame lc or ls is above 0 it fills amber and swells back.
  const dotR = useDerivedValue(() => {
    const landed = lc.get() > 0 || ls.get() > 0;
    const s = landed ? motion.launchGhostDot + (1 - motion.launchGhostDot) * ls.get() : 1 - (1 - motion.launchGhostDot) * gs.get();
    return SYMBOL_DOT.r * s;
  });
  const dotColor = useDerivedValue(() => {
    const ghost = mixColors(motion.launchGhost, c.bg, c.text);
    return lc.get() > 0 || ls.get() > 0 ? mixColors(lc.get(), ghost, c['now-dot']) : mixColors(g.get(), c['now-dot'], ghost);
  });

  // The ripple lives in overlay dp space (not scaled by the symbol group), centred on the dot.
  const ringC = useDerivedValue(() => dotCenter(geo, p.get()));
  const ringR = useDerivedValue(() => {
    const k = geo.kN * (1 - (1 - geo.m) * p.get());
    return SYMBOL_DOT.r * k + motion.launchRippleGrow * rp.get();
  });
  const ringWidth = useDerivedValue(() => {
    const [from, to] = motion.launchRippleWidth;
    return from + (to - from) * rp.get();
  });
  const ringColor = useDerivedValue(() => {
    const col = Skia.Color(c['now-dot']);
    const a = rp.get() > 0 && rp.get() < 1 ? motion.launchRippleAlpha * (1 - rp.get()) : 0;
    return new Float32Array([col[0], col[1], col[2], a]);
  });

  // The exit: a circle opening from the dot's current centre cuts away everything, bg included.
  const hole = useDerivedValue(() => {
    const d = dotCenter(geo, p.get());
    return Skia.Path.Circle(d.x, d.y, h.get());
  });

  const strokeW = 2 * SYMBOL_HW;
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { pointerEvents: exiting ? 'none' : 'auto' }, container]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {/* Not a control: no feedback, hidden from TalkBack. A tap skips once the app is ready. */}
      <Pressable
        style={StyleSheet.absoluteFill}
        accessible={false}
        onPress={() => tapAction({ ready: ready.current, exiting: out.current }) === 'skip' && exit()}
      >
        {size && (
          // No androidWarmup: its first-frame bitmap is never cleared and shows through a transparent canvas.
          <Canvas style={StyleSheet.absoluteFill} onSize={canvasSize}>
            <Group clip={hole} invertClip>
              <Fill color={c.bg} />
              <Circle c={ringC} r={ringR} style="stroke" strokeWidth={ringWidth} color={ringColor} />
              <Group transform={symbol}>
                <Path path={paths.guide} style="stroke" strokeWidth={strokeW} strokeCap="round" strokeJoin="round" color={guideColor} />
                <Group opacity={barShown}>
                  <Path path={paths.bar} style="stroke" strokeWidth={strokeW} strokeCap="round" strokeJoin="round" color={c.text} start={0} end={barEnd} />
                </Group>
                <Group opacity={mainShown}>
                  <Path path={paths.main} style="stroke" strokeWidth={strokeW} strokeCap="round" strokeJoin="round" color={c.text} start={0} end={mainEnd} />
                </Group>
                <Circle cx={SYMBOL_DOT.cx} cy={SYMBOL_DOT.cy} r={dotR} color={dotColor} />
              </Group>
              <Group transform={word}>
                <Path path={paths.word} style="stroke" strokeWidth={2 * WORDMARK_HW} strokeCap="round" strokeJoin="round" color={wordColor} />
              </Group>
            </Group>
          </Canvas>
        )}
      </Pressable>
    </Animated.View>
  );
}

// A Skia throw must never leave a blank overlay on top of the app.
class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Cold start only (design/pages/launch.md). Rendered outside SQLiteProvider so it draws before the database opens.
export function LaunchIntro() {
  const reduced = useReducedMotion();
  const [plan] = useState(() => (played ? null : launchPlan({ reducedMotion: reduced })));
  const [done, setDone] = useState(false);
  useEffect(() => {
    played = true;
  }, []);
  if (!plan?.play || done) return null;
  return (
    <Guard
      onError={() => {
        introFailed();
        setDone(true);
      }}
    >
      <Intro plan={plan} onDone={setDone} />
    </Guard>
  );
}
