import { Canvas, Circle, PaintStyle, Path, Picture, Skia, StrokeCap, createPicture, type SkPaint } from '@shopify/react-native-skia';
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type HostInstance,
  type TextInputProps,
} from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '@/components/Button';
import type { BackupCounts } from '@/db/backup';
import { quickFade, spring } from '@/motion/springs';
import { colors, motion } from '@/theme/tokens';
import { focusElement } from '@/ui/a11y';
import { countParts, groupDigits, type CountPart } from './backupText';
import { makePieces, pieceAt, type Piece, type PieceState } from './confetti';

export type CelebrationKind = 'export' | 'import';

type Props = {
  open: boolean;
  kind: CelebrationKind;
  counts: BackupCounts;
  onClose: () => void;
  // After the exit fade, when the layer is gone: focus goes back to the row that opened it.
  onClosed: () => void;
};

const DISC = 112;
const COPY = {
  export: {
    headline: 'Data backed up!',
    line: 'Your progress is safe.',
    settingsOnly: 'Your settings are saved.',
    stroke: 'M35 57 L50 72 L77 44',
  },
  import: {
    headline: 'Data restored!',
    line: 'Your progress is back.',
    settingsOnly: 'Your settings are restored.',
    // Counter-clockwise arc (radius 25 round 56,56, gap at the lower-left), arrowhead at its end, drawn last.
    stroke: 'M51.66 80.62 A25 25 0 1 0 33.34 66.57 L35.93 56.91 L33.34 66.57 L24.27 62.35',
  },
};
const t0 = motion.celebrateText;
const step = motion.staggerEntrance;
const easeStandard = Easing.bezier(0.2, 0, 0, 1);

// Export and import celebration (settings.md §14.9, DESIGN.md §4.13 / §5.21). Render inside <Overlay modal>.
export function BackupCelebration({ open, kind, counts, onClose, onClosed }: Props) {
  const copy = COPY[kind];
  const scheme = useScheme();
  const c = colors[scheme];
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const headlineRef = useRef<HostInstance>(null);

  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const closed = useEffectEvent(() => onClosed());
  // Whole layer: reduced-motion fade in, and the exit (which overrides every running entrance).
  const layer = useSharedValue(reduced ? 0 : 1);
  const backdrop = useSharedValue(reduced ? 1 : 0);
  const disc = useSharedValue(reduced ? 1 : 0);
  const check = useSharedValue(reduced ? 1 : 0);
  const count = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (open) {
      if (reduced) layer.set(withTiming(1, quickFade));
      else {
        layer.set(1);
        backdrop.set(withSpring(1, spring('effectsDefault')));
        disc.set(withDelay(motion.celebrateDisc, withSpring(1, spring('spatialDefault'))));
        check.set(withDelay(motion.celebrateCheck, withSpring(1, spring('spatialSlow'))));
        count.set(withDelay(t0 + 2 * step, withTiming(1, { duration: motion.celebrateCount, easing: easeStandard })));
      }
    } else {
      const done = (finished?: boolean) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setMounted, false);
          scheduleOnRN(closed);
        }
      };
      layer.set(reduced ? withTiming(0, quickFade, done) : withSpring(0, spring('effectsFast'), done));
    }
  }, [open, reduced, layer, backdrop, disc, check, count]);

  // The headline is the announcement: focus there, no extra announce() (it would double the speech).
  useEffect(() => {
    if (open) focusElement(headlineRef);
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [open, onClose]);

  // Disc centre relative to the layer, the confetti origin.
  const rootRef = useRef<HostInstance>(null);
  const discRef = useRef<HostInstance>(null);
  const origin = useSharedValue({ x: -1000, y: -1000 });
  const measureOrigin = () =>
    rootRef.current?.measureInWindow((rx, ry) =>
      discRef.current?.measureInWindow((x, y, w, h) => origin.set({ x: x - rx + w / 2, y: y - ry + h / 2 })),
    );

  const layerStyle = useAnimatedStyle(() => ({ opacity: layer.get() }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.get() }));
  const discStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, disc.get()),
    transform: [{ scale: 0.4 + 0.6 * disc.get() }],
  }));

  const parts = countParts(counts);
  const spoken = parts.map((p) => `${groupDigits(p.n)} ${p.spoken}`).join(', ');

  // Counts stack one per line when the final line does not fit the column (§14.9).
  const [column, setColumn] = useState(0);
  const [line, setLine] = useState(0);
  const stacked = column > 0 && line > column;

  if (!mounted) return null;

  return (
    <Animated.View
      ref={rootRef}
      onLayout={measureOrigin}
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, layerStyle]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }, backdropStyle]} />
      {/* key: pieces are built once, so rebuild them if a 'system' theme reports the new scheme a frame late. */}
      {!reduced && <Confetti key={scheme} origin={origin} scheme={scheme} />}
      <View className="flex-1 w-full max-w-[400px] self-center px-6" style={{ paddingTop: insets.top }}>
        <ScrollView
          className="mb-6"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 48 }}
        >
          {/* Re-measured when the stack changes height (counts stacking re-centres the disc). */}
          <View className="items-center" onLayout={measureOrigin}>
            <Animated.View
              ref={discRef}
              onLayout={measureOrigin}
              importantForAccessibility="no-hide-descendants"
              style={[{ width: DISC, height: DISC }, discStyle]}
            >
              <Canvas style={{ width: DISC, height: DISC }}>
                <Circle cx={DISC / 2} cy={DISC / 2} r={DISC / 2} color={c.positive} />
                <Path
                  path={copy.stroke}
                  style="stroke"
                  strokeWidth={8}
                  strokeCap="round"
                  strokeJoin="round"
                  color={c.bg}
                  start={0}
                  end={check}
                />
              </Canvas>
            </Animated.View>
            <Rise delay={t0} reduced={reduced}>
              <Text
                ref={headlineRef}
                role="heading"
                maxFontSizeMultiplier={1.3}
                className="mt-8 text-center font-sans text-display font-semibold text-text"
              >
                {copy.headline}
              </Text>
            </Rise>
            <Rise delay={t0 + step} reduced={reduced}>
              <Text className="mt-2 text-center font-sans text-body font-normal text-text-secondary">
                {copy.line}
              </Text>
            </Rise>
            <Rise delay={t0 + 2 * step} reduced={reduced}>
              <View className="mt-6 w-full" onLayout={(e) => setColumn(e.nativeEvent.layout.width)}>
                {parts.length === 0 ? (
                  <Text className="text-center font-sans text-title font-semibold text-text">{copy.settingsOnly}</Text>
                ) : (
                  <View
                    accessible
                    accessibilityLabel={spoken}
                    className={stacked ? 'items-center gap-y-1' : 'flex-row justify-center'}
                  >
                    {parts.map((p, i) => (
                      <View key={p.type} className="flex-row">
                        {!stacked && i > 0 && <Sep />}
                        <Count part={p} progress={count} reduced={reduced} />
                      </View>
                    ))}
                  </View>
                )}
                {/* Off-screen one-line measure of the final counts. */}
                <View
                  pointerEvents="none"
                  importantForAccessibility="no-hide-descendants"
                  className="absolute left-0 top-0 flex-row opacity-0"
                  style={{ width: 10000 }}
                >
                  <Text className="font-sans text-title font-semibold" onLayout={(e) => setLine(e.nativeEvent.layout.width)}>
                    {parts.map((p) => `${groupDigits(p.n)} ${p.word}`).join(' · ')}
                  </Text>
                </View>
              </View>
            </Rise>
          </View>
        </ScrollView>
        <Rise delay={t0 + 3 * step} reduced={reduced}>
          <View style={{ marginBottom: insets.bottom + 24 }}>
            <Button variant="filled" wide label="Nice!" accessibilityHint="Closes this screen" onPress={onClose} />
          </View>
        </Rise>
      </View>
    </Animated.View>
  );
}

// Text entrance: opacity (effects) + rise of entrance-rise (spatial), started together after `delay`.
function Rise({ delay, reduced, children }: { delay: number; reduced: boolean; children: ReactNode }) {
  const v = useSharedValue(reduced ? 1 : 0);
  const y = useSharedValue(reduced ? 0 : motion.entranceRise);
  useEffect(() => {
    if (reduced) return;
    v.set(withDelay(delay, withSpring(1, spring('effectsDefault'))));
    y.set(withDelay(delay, withSpring(0, spring('spatialDefault'))));
  }, [delay, reduced, v, y]);
  const style = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ translateY: y.get() }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Sep() {
  return <Text className="font-sans text-title font-semibold text-text-secondary"> · </Text>;
}

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);
const numberStyle = 'p-0 font-sans text-title font-semibold text-text';

// The number counts up on the UI thread (animated text prop, no React state), in a box as wide as its final
// string and right-aligned, so the line never reflows while digits are added.
function Count({ part, progress, reduced }: { part: CountPart; progress: SharedValue<number>; reduced: boolean }) {
  const final = groupDigits(part.n);
  const props = useAnimatedProps(() => ({ text: groupDigits(Math.floor(part.n * progress.get())) }) as TextInputProps);
  return (
    <View className="flex-row" importantForAccessibility="no-hide-descendants">
      <View>
        <Text className={`${numberStyle} opacity-0`} style={{ fontVariant: ['tabular-nums'] }}>
          {final}
        </Text>
        <AnimatedTextInput
          editable={false}
          defaultValue={reduced ? final : '0'}
          animatedProps={props}
          className={`absolute bottom-0 right-0 top-0 text-right ${numberStyle}`}
          style={{ fontVariant: ['tabular-nums'] }}
        />
      </View>
      <Text className="font-sans text-title font-semibold text-text"> {part.word}</Text>
    </View>
  );
}

// One Skia canvas behind the content; one clock drives every piece (closed form, no per-frame React state).
function Confetti({ origin, scheme }: { origin: SharedValue<{ x: number; y: number }>; scheme: 'light' | 'dark' }) {
  const [pieces] = useState<Piece[]>(() => makePieces(Math.random, scheme));
  // One paint per colour, made once; the draw loop only sets alpha, style and width on them.
  const [paints] = useState(() => {
    const byColor: Record<string, SkPaint> = {};
    for (const { color } of pieces) {
      if (byColor[color]) continue;
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      paint.setStrokeCap(StrokeCap.Round);
      paint.setColor(Skia.Color(color));
      byColor[color] = paint;
    }
    return byColor;
  });
  const [done, setDone] = useState(false);
  const end = motion.celebrateBurst + Math.max(...pieces.map((p) => p.life));
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(
      withTiming(end, { duration: end, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(setDone, true);
      }),
    );
  }, [clock, end]);

  const picture = useDerivedValue(() =>
    createPicture((canvas) => {
      const ms = clock.get() - motion.celebrateBurst;
      if (ms < 0) return;
      const { x: ox, y: oy } = origin.get();
      const s: PieceState = { x: 0, y: 0, rotation: 0, scaleY: 1, opacity: 0 };
      for (const p of pieces) {
        pieceAt(p, ms, s);
        if (s.opacity <= 0) continue;
        const paint = paints[p.color];
        paint.setAlphaf(s.opacity);
        canvas.save();
        canvas.translate(ox + s.x, oy + s.y);
        canvas.rotate(s.rotation, 0, 0);
        if (p.stroke) {
          // Length along local y, so the flutter's scaleY foreshortens it like a flipping strip of paper.
          canvas.scale(1, s.scaleY);
          paint.setStyle(PaintStyle.Stroke);
          paint.setStrokeWidth(p.width);
          canvas.drawLine(0, -p.size / 2, 0, p.size / 2, paint);
        } else {
          paint.setStyle(PaintStyle.Fill);
          canvas.drawCircle(0, 0, p.size / 2, paint);
        }
        canvas.restore();
      }
    }),
  );

  if (done) return null;
  return (
    <View testID="confetti" pointerEvents="none" importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
}
