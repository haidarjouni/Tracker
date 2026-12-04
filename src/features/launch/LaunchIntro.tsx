import { Canvas, Circle, Group, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { Component, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Appearance, AppState, Pressable, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { exitAt, launchGeometry, launchPlan, tapAction } from '@/lib/launch';
import {
  GLYPHS,
  LOCKUP_CENTER,
  SYMBOL_CENTER,
  SYMBOL_DOT,
  SYMBOL_HW,
  SYMBOL_STROKES,
  WORDMARK_HW,
  arcSegments,
  type Prim,
} from '@/lib/logoGeometry';
import { spring } from '@/motion/springs';
import { colors } from '@/theme/tokens';
import { beginIntro, introExit, introFailed, introHandoff, onAppReady } from '@/ui/splash';

// The native splash follows the phone's theme, so the intro does too. Read when this module first evaluates,
// before PreferencesProvider applies the stored theme with Appearance.setColorScheme. Never re-read.
const splashScheme = Appearance.getColorScheme() === 'light' ? 'light' : 'dark';

// Once per JS context: a resume or a recreated Activity never replays it.
let played = false;

function primPath(p: Prim): SkPath {
  const b = Skia.PathBuilder.Make();
  if (p.k === 'line') return b.moveTo(p.x1, p.y1).lineTo(p.x2, p.y2).build();
  const oval = Skia.XYWHRect(p.cx - p.r, p.cy - p.r, 2 * p.r, 2 * p.r);
  arcSegments(p).forEach((a, i) => b.arcToOval(oval, a.from, a.sweep, i === 0));
  return b.build();
}

// A glyph is not drawn at all until its trim is above 0.001: a zero-length round cap would be a stray dot.
function Glyph({ prims, color, go, frozen, delay }: { prims: Prim[]; color: string; go: boolean; frozen: boolean; delay: number }) {
  const trim = useSharedValue(0);
  const end = useDerivedValue(() => Math.min(trim.get(), 1));
  const shown = useDerivedValue(() => (trim.get() > 0.001 ? 1 : 0));
  useEffect(() => {
    if (go) trim.set(withDelay(delay, withSpring(1, spring('spatialDefault'))));
  }, [go, delay, trim]);
  useEffect(() => {
    if (!frozen) return;
    cancelAnimation(trim);
    trim.set(1);
  }, [frozen, trim]);
  return (
    <Group opacity={shown}>
      {prims.map((p, i) => (
        <Path
          key={i}
          path={primPath(p)}
          style="stroke"
          strokeWidth={2 * WORDMARK_HW}
          strokeCap="round"
          strokeJoin="round"
          color={color}
          start={0}
          end={end}
        />
      ))}
    </Group>
  );
}

function Intro({ plan, onDone }: { plan: Extract<ReturnType<typeof launchPlan>, { play: true }>; onDone: (done: boolean) => void }) {
  const c = colors[splashScheme];
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [go, setGo] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [exiting, setExiting] = useState(false);
  const p = useSharedValue(0);
  const o = useSharedValue(1);
  const started = useRef(false);
  const t0 = useRef(0);
  const ready = useRef(false);
  const out = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const geo = launchGeometry(size?.w ?? 0, size?.h ?? 0);
  const { origin } = geo;

  const exit = () => {
    if (out.current) return;
    out.current = true;
    clearTimeout(timer.current);
    setExiting(true);
    o.set(withSpring(0, spring('effectsDefault')));
    introExit();
  };
  const exitNow = useEffectEvent(() => exit());

  // No first frame within 500 ms of mounting (no layout, a stuck canvas): give up quietly.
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

  // Two frames after the canvas mounts it has drawn: that is F0.
  const laidOut = size !== null;
  useEffect(() => {
    if (!laidOut) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setGo(true));
    });
    return () => cancelAnimationFrame(id);
  }, [laidOut]);

  // F0: hand over from the native splash, start every motion at once on the UI thread.
  useEffect(() => {
    if (!go) return;
    started.current = true;
    t0.current = performance.now();
    introHandoff();
    p.set(withDelay(plan.hold, withSpring(1, spring('spatialSlow'))));
    return onAppReady(() => {
      ready.current = true;
      const at = performance.now() - t0.current;
      timer.current = setTimeout(exitNow, (exitAt(at) ?? at) - at);
    });
  }, [go, p, plan.hold]);

  // Leaving the app jumps all motion to its end; coming back runs the exit if the app is ready.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') {
        setFrozen(true);
        cancelAnimation(p);
        p.set(1);
      } else if (ready.current) exitNow();
    });
    return () => sub.remove();
  }, [p]);

  useAnimatedReaction(
    () => o.get() < 0.01,
    (gone, prev) => {
      if (gone && !prev) scheduleOnRN(onDone, true);
    },
  );

  const fade = useAnimatedStyle(() => ({ opacity: o.get() }));
  const symbol = useDerivedValue(() => {
    const k = p.get();
    return [
      { translateX: origin.x + geo.symbolX * k },
      { translateY: origin.y },
      { scale: geo.kN * (1 - (1 - geo.m) * k) },
      { translateX: -SYMBOL_CENTER.x },
      { translateY: -SYMBOL_CENTER.y },
    ];
  });
  const word = [
    { translateX: origin.x },
    { translateY: origin.y },
    { scale: geo.kF },
    { translateX: -LOCKUP_CENTER.x },
    { translateY: -LOCKUP_CENTER.y },
  ];

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, pointerEvents: exiting ? 'none' : 'auto' }, fade]}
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
          // androidWarmup draws the first frame before the GPU surface is ready (as the theme reveal does).
          <Canvas style={StyleSheet.absoluteFill} androidWarmup>
            <Group transform={symbol}>
              {SYMBOL_STROKES.map((s, i) => (
                <Path
                  key={i}
                  path={primPath(s)}
                  style="stroke"
                  strokeWidth={2 * SYMBOL_HW}
                  strokeCap="round"
                  strokeJoin="round"
                  color={c.text}
                />
              ))}
              <Circle cx={SYMBOL_DOT.cx} cy={SYMBOL_DOT.cy} r={SYMBOL_DOT.r} color={c['now-dot']} />
            </Group>
            <Group transform={word}>
              {GLYPHS.map((g, i) => (
                <Glyph key={i} prims={g} color={c.text} go={go} frozen={frozen} delay={plan.hold + plan.glyphDelays[i]} />
              ))}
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
