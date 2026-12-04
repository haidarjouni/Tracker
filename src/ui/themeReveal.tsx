import { Canvas, Group, Image, Skia, makeImageFromView, type SkImage } from '@shopify/react-native-skia';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { AppState, BackHandler, StyleSheet, View, type HostInstance, type LayoutRectangle } from 'react-native';
import { cancelAnimation, useAnimatedReaction, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { schemeValue, useScheme } from '@/hooks/useScheme';
import { spring } from '@/motion/springs';
import { motion, themeVars } from '@/theme/tokens';
import { mark } from '@/debug/perf';

export type Point = { x: number; y: number };
type Cover = Point & { image: SkImage; from: 'light' | 'dark'; corner: number };

// The mounted ThemeRoot; null in tests and before the first render.
let run: ((origin: Point, apply: () => void) => Promise<void>) | null = null;

// Theme reveal (DESIGN.md §4.12): snapshot the window, cover it, apply the theme underneath, then grow a hole
// from `origin` (window coordinates) once the new colours have rendered. Nothing waits on Android. Any failure
// falls back to applying instantly. Resolves when the overlay is gone; `apply` must change the scheme.
export function revealTheme(origin: Point, apply: () => void): Promise<void> {
  if (!run) {
    apply();
    return Promise.resolve();
  }
  return run(origin, apply);
}

// Whether a reveal covers the screen: the Theme picker's indicator jumps instead of sliding (DESIGN.md §5.18).
let covering = false;
const subs = new Set<() => void>();
export function useRevealing(): boolean {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => covering,
  );
}

// Built once per scheme: a new vars() object on each render makes NativeWind hand a new variable context to every
// class-styled view below, so the whole app re-renders when only the cover changes.
const VARS = { light: vars(themeVars('light')), dark: vars(themeVars('dark')) };

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

// The app's root view: theme colour variables, status bar style and the reveal overlay above everything.
export function ThemeRoot({ children }: { children: ReactNode }) {
  const scheme = useScheme();
  mark(`ThemeRoot render scheme=${scheme}`);
  // Set during render, before any child renders: worklet colours are right on a cold start in Dark and after a
  // hot reload, not only from the next commit. Idempotent.
  if (schemeValue.get() !== scheme) schemeValue.set(scheme);
  const ref = useRef<HostInstance>(null);
  const [size, setSize] = useState<LayoutRectangle | null>(null);
  const [cover, setCover] = useState<Cover | null>(null);
  const r = useSharedValue(0);
  const busy = useRef(false);
  // Set by the open effect: the new scheme rendered and the hole is growing.
  const opened = useRef(false);
  // Resolves the running reveal's promise.
  const finish = useRef<(() => void) | undefined>(undefined);

  const end = () => {
    mark(`cover end opened=${opened.current}`);
    // No r.set(0) here: the cover is still drawn until React removes it, and a zero hole would show the whole
    // old snapshot for a frame. The next reveal resets r before it mounts its cover.
    cancelAnimation(r);
    setCover((c) => {
      c?.image.dispose();
      return null;
    });
    busy.current = false;
    finish.current?.();
  };

  useEffect(() => {
    run = async (origin, apply) => {
      if (busy.current || !size) return apply();
      busy.current = true;
      const done = new Promise<void>((resolve) => {
        finish.current = resolve;
      });
      const from = scheme;
      // Skia's types predate host instances; it only needs the node handle.
      const image = await makeImageFromView(ref as unknown as RefObject<number | null>).catch(() => null);
      if (!image) {
        busy.current = false;
        return apply();
      }
      const corner = Math.max(
        Math.hypot(origin.x, origin.y),
        Math.hypot(size.width - origin.x, origin.y),
        Math.hypot(origin.x, size.height - origin.y),
        Math.hypot(size.width - origin.x, size.height - origin.y),
      );
      opened.current = false;
      r.set(0);
      mark(`cover on from=${from}`);
      setCover({ ...origin, image, from, corner });
      // Two frames: the overlay is on screen before anything changes under it. One frame flashed the new theme
      // before the cover (filmed on a Realme phone, 2026-12-04).
      await frame();
      await frame();
      try {
        apply();
      } catch (e) {
        // Never leave the touch-blocking overlay up.
        end();
        throw e;
      }
      // The scheme must have changed by now; if not (batched back to `from`), nothing would open the hole
      // and the overlay would block touches for good.
      await frame();
      await frame();
      if (!opened.current) mark('guard: not opened after 2 frames');
      if (!opened.current) end();
      await done;
    };
    return () => {
      run = null;
    };
  });

  const active = cover !== null;
  // The picker jumps under every reveal: the scheme always changes.
  useEffect(() => {
    covering = active;
    subs.forEach((s) => s());
  }, [active]);

  // The new theme has rendered under the overlay: open the hole.
  useEffect(() => {
    if (!cover || scheme === cover.from) return;
    opened.current = true;
    mark(`hole opens scheme=${scheme}`);
    r.set(withSpring(cover.corner + motion.revealOverscan, spring('reveal')));
  }, [scheme, cover, r]);

  // Removed on the first frame the hole passes the farthest corner, not at the end of the spring.
  const corner = cover?.corner ?? Infinity;
  useAnimatedReaction(
    () => r.get() >= corner,
    (past, prev) => {
      if (past && !prev) scheduleOnRN(end);
    },
  );

  // Back or leaving the app ends the reveal on that frame; Back then acts as usual.
  useEffect(() => {
    if (!active) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      end();
      return false;
    });
    const app = AppState.addEventListener('change', (s) => s !== 'active' && end());
    return () => {
      back.remove();
      app.remove();
    };
    // end is recreated each render and only touches refs and setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const x = cover?.x ?? 0;
  const y = cover?.y ?? 0;
  const hole = useDerivedValue(() => Skia.Path.Circle(x, y, r.get()));

  return (
    <View
      ref={ref}
      collapsable={false}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
      className="flex-1 bg-bg"
      style={VARS[scheme]}
    >
      {children}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {cover && size && (
        // Blocks touches; hidden from TalkBack so focus stays on the selected item.
        <View style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
          {/* androidWarmup: draws the first frame before the GPU surface is ready, so the cover is never blank
              while the new theme renders under it. */}
          <Canvas style={StyleSheet.absoluteFill} androidWarmup>
            <Group clip={hole} invertClip>
              <Image image={cover.image} x={0} y={0} width={size.width} height={size.height} fit="fill" />
            </Group>
          </Canvas>
        </View>
      )}
    </View>
  );
}
