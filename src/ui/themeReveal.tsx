import { Canvas, Group, Image, Skia, makeImageFromView, type SkImage } from '@shopify/react-native-skia';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { AppState, BackHandler, StyleSheet, View, useColorScheme, type HostInstance, type LayoutRectangle } from 'react-native';
import { cancelAnimation, useAnimatedReaction, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring } from '@/motion/springs';
import { motion, themeVars } from '@/theme/tokens';

export type Point = { x: number; y: number };
// `changes`: the caller knows the theme visibly changes (Light or Dark picked), so the picker may jump at once.
type Cover = Point & { image: SkImage; from: 'light' | 'dark'; corner: number; changes: boolean };

// The mounted ThemeRoot; null in tests and before the first render.
let run: ((origin: Point, apply: () => void, changes: boolean) => Promise<void>) | null = null;

// Theme reveal (DESIGN.md §4.12): snapshot the window, cover it, apply the theme underneath, then grow a hole
// from `origin` (window coordinates). Any failure falls back to applying instantly. `changes`: false when it
// is not yet known whether anything visibly changes (System picked).
export function revealTheme(origin: Point, apply: () => void, changes: boolean): Promise<void> {
  if (!run) {
    apply();
    return Promise.resolve();
  }
  return run(origin, apply, changes);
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

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
// With System picked the new theme is unknown until the phone reports it; no change by then means nothing to reveal.
const NO_CHANGE_MS = 300;

// The app's root view: theme colour variables, status bar style and the reveal overlay above everything.
export function ThemeRoot({ children }: { children: ReactNode }) {
  const scheme = useColorScheme() ?? 'dark';
  const ref = useRef<HostInstance>(null);
  const [size, setSize] = useState<LayoutRectangle | null>(null);
  const [cover, setCover] = useState<Cover | null>(null);
  const r = useSharedValue(0);
  const busy = useRef(false);
  const noChange = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const end = () => {
    clearTimeout(noChange.current);
    cancelAnimation(r);
    r.set(0);
    setCover((c) => {
      c?.image.dispose();
      return null;
    });
    busy.current = false;
  };

  useEffect(() => {
    run = async (origin, apply, changes) => {
      if (busy.current || !size) return apply();
      busy.current = true;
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
      setCover({ ...origin, image, from, corner, changes });
      // Two frames: the overlay is on screen before anything changes under it.
      await frame();
      await frame();
      apply();
      noChange.current = setTimeout(end, NO_CHANGE_MS);
    };
    return () => {
      run = null;
    };
  });

  const active = cover !== null;
  // The picker jumps only under a reveal that opens (the new theme has rendered); a System pick that changes
  // nothing keeps its slide.
  const jumping = active && (cover.changes || scheme !== cover.from);
  useEffect(() => {
    covering = jumping;
    subs.forEach((s) => s());
  }, [jumping]);

  // The new theme has rendered under the overlay: open the hole.
  useEffect(() => {
    if (!cover || scheme === cover.from) return;
    clearTimeout(noChange.current);
    r.set(withSpring(cover.corner + motion.revealOverscan, spring('spatialSlow')));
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
      style={vars(themeVars(scheme))}
    >
      {children}
      <StatusBar style="auto" />
      {cover && size && (
        // Blocks touches; hidden from TalkBack so focus stays on the selected item.
        <View style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
          <Canvas style={StyleSheet.absoluteFill}>
            <Group clip={hole} invertClip>
              <Image image={cover.image} x={0} y={0} width={size.width} height={size.height} fit="fill" />
            </Group>
          </Canvas>
        </View>
      )}
    </View>
  );
}
