// Shared Skia chart (DESIGN.md §6). Contract: docs/superpowers/specs/2026-12-03-chart-engine-design.md
import {
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Line,
  Path,
  Points,
  Skia,
  Text as SkiaText,
  listFontFamilies,
  matchFont,
  useFont,
  vec,
  type SkFont,
  type SkPath,
} from '@shopify/react-native-skia';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import {
  ReduceMotion,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { quickFade, spring } from '@/motion/springs';
import { colors, stroke } from '@/theme/tokens';
import { dayIndex } from './days';
import { buildMarks, type Mark } from './marks';
import { chartYScale, rangeWindow, toMatrix, xTicks } from './scales';
import { nearestIndex, stepIndex } from './scrub';
import { lineBreakDays, linePath, thinLine, trimLine, windowPoints } from './series';
import type { ChartMode, Point, Range, Selection } from './types';

export type ChartProps = {
  mode: ChartMode;
  range: Range;
  today: string;
  values: Point[];
  line?: Point[];
  goal: number | null;
  goalLabel?: string;
  formatTick: (v: number) => string;
  renderReadout: (sel: Selection | null) => ReactNode;
  a11yLabel: string;
  a11yValue: (sel: Selection | null) => string;
  emptyText: string;
  emptyRangeText: string;
  onePointText: string;
  land?: { key: string | number; delay: number };
};

const PLOT = 184;
const X_ROW = 20; // space-1 + 16 dp caption row
const CAPTION = 12;
const NOW_R = 5; // 10 dp now-dot
const CASING = stroke.casing;
// The line stops 4 dp short of the now-dot's edge; its round cap reaches half the stroke past the path end.
const DOT_GAP = NOW_R + 4 + stroke.trend / 2;
const SCRUB_HOLD = 1500;
const EMPTY_BASELINE = PLOT - 7; // leaves room for the 10 dp ring and its stroke
const INSET = 8; // x inset of the first and last day, so the now-dot (7 dp with casing) is never cut

// Manrope is embedded with expo-font, which Skia's system font manager may not see; then load the TTF.
const manropeTtf = require('@expo-google-fonts/manrope/500Medium/Manrope_500Medium.ttf');
let systemManrope: boolean | undefined;
function hasSystemManrope(): boolean {
  if (systemManrope === undefined) systemManrope = listFontFamilies().includes('Manrope');
  return systemManrope;
}
function useCaptionFont(): SkFont | null {
  const system = hasSystemManrope();
  const loaded = useFont(system ? null : manropeTtf, CAPTION);
  return system ? matchFont({ fontFamily: 'Manrope', fontSize: CAPTION, fontWeight: '500' }) : loaded;
}

type Label = { text: string; x: number; y: number; goal?: boolean };
type Layer = { key: string; ticks: number[]; goalLine: number | null; labels: Label[] };
type M = { sx: SharedValue<number>; sy: SharedValue<number>; tx: SharedValue<number>; ty: SharedValue<number> };

export function Chart({
  mode,
  range,
  today,
  values,
  line,
  goal,
  goalLabel,
  formatTick,
  renderReadout,
  a11yLabel,
  a11yValue,
  emptyText,
  emptyRangeText,
  onePointText,
  land,
}: ChartProps) {
  const c = colors[useScheme()];
  const reduced = useReducedMotion();
  const font = useCaptionFont();
  const [width, setWidth] = useState(0);

  // Data, in data space (x = day index, y = value).
  const first = values[0]?.date ?? null;
  const win = rangeWindow(range, today, first);
  const start = dayIndex(win.start);
  const end = dayIndex(win.end);
  const pxPerDay = width ? (width - 2 * INSET) / (end - start + 1) : 0;
  const visible = values.filter((p) => p.day >= start && p.day <= end);
  const lineAll = mode === 'points' ? values : (line ?? []);
  const lineVisible = lineAll.filter((p) => p.day >= start && p.day <= end);
  const state = values.length === 0 ? 'empty' : visible.length === 0 ? 'emptyRange' : values.length === 1 ? 'one' : 'data';
  const showMarks = state === 'data' || state === 'one';

  const marks: Mark[] = buildMarks(mode, range, visible, lineAll, goal, pxPerDay);
  const ys = chartYScale(
    mode,
    mode === 'bars' ? marks.map((k) => k.value) : visible.map((p) => p.value),
    lineVisible.map((p) => p.value),
    goal,
    showMarks,
  );
  const target = toMatrix(win, ys, { width: width || 1, height: PLOT, inset: INSET });

  // The previous range, so the zoom's path covers both windows.
  const [ranges, setRanges] = useState({ cur: range, prev: range });
  if (ranges.cur !== range) setRanges({ cur: range, prev: ranges.cur });
  // Once the zoom settles, the path only needs the current window again.
  const dropPrevRange = () => setRanges((r) => (r.prev === r.cur ? r : { cur: r.cur, prev: r.cur }));
  const prevWin = rangeWindow(ranges.prev, today, first);

  const showLine = state === 'data' && lineAll.length > 1;
  const nowPoint = showMarks ? (lineAll.at(-1) ?? values.at(-1)!) : null;
  // Trend / average lines break across 7+ days without an entry; the waist line never breaks.
  const breakDays = mode === 'points' ? Infinity : lineBreakDays(pxPerDay);
  // Paths are built once per data and range, in data space, from the old and new windows (± 1 point),
  // thinned for the target range; the matrix maps them to pixels per frame.
  const pathPoints = windowPoints(lineAll, prevWin, win);
  const thinned = pxPerDay ? thinLine(pathPoints, pxPerDay) : pathPoints;
  const trim = showLine ? trimLine(thinned, breakDays) : null;
  const basePath = showLine ? Skia.Path.MakeFromSVGString(linePath(thinned, breakDays)) : null;
  const goalShown = goal !== null && (showMarks || mode === 'bars');

  // Labels at their target positions; they crossfade, they do not move.
  const py = (v: number) => target.sy * v + target.ty;
  const labels: Label[] = [];
  if (font && width) {
    const right = (text: string) => width - font.getTextWidth(text);
    if (showMarks) {
      for (const t of ys.ticks) {
        const text = formatTick(t);
        labels.push({ text, x: right(text), y: Math.max(CAPTION, py(t) - 4) });
      }
    }
    if (showMarks || state === 'emptyRange') {
      for (const t of xTicks(range, win.start, win.end)) {
        const w = font.getTextWidth(t.label);
        const x = Math.min(width - w, Math.max(0, target.sx * t.day + target.tx - w / 2));
        labels.push({ text: t.label, x, y: PLOT + 4 + CAPTION });
      }
    }
    if (goalShown && goalLabel && ys.goal) {
      const y = ys.goal === 'line' ? py(goal) - 4 : ys.goal === 'pinnedBottom' ? PLOT - 4 : CAPTION + 2;
      labels.push({ text: goalLabel, x: right(goalLabel), y: Math.max(CAPTION, y), goal: true });
    }
  }
  const layer: Layer = {
    key: JSON.stringify([showMarks ? ys.ticks : [], labels, ys.goal, goal]),
    ticks: showMarks ? ys.ticks : [],
    goalLine: goalShown && ys.goal === 'line' ? goal : null,
    labels,
  };
  const [layers, setLayers] = useState<{ cur: Layer; prev: Layer | null }>({ cur: layer, prev: null });
  if (layers.cur.key !== layer.key) setLayers({ cur: layer, prev: layers.cur });
  // The old tick set unmounts once faded out, so its gridlines stop following the zoom.
  const dropPrev = () => setLayers((l) => (l.prev ? { cur: l.cur, prev: null } : l));

  // Matrix zoom.
  const sx = useSharedValue(target.sx);
  const sy = useSharedValue(target.sy);
  const tx = useSharedValue(target.tx);
  const ty = useSharedValue(target.ty);
  const m: M = { sx, sy, tx, ty };
  const placed = useRef(false);
  const marksOpacity = useSharedValue(1);
  useEffect(() => {
    if (!width) return;
    const pairs = [
      [sx, target.sx],
      [sy, target.sy],
      [tx, target.tx],
      [ty, target.ty],
    ] as const;
    if (!placed.current || reduced) {
      for (const [v, to] of pairs) v.set(to);
      if (placed.current) {
        // Reduced motion: the new state fades in instead of zooming.
        marksOpacity.set(0);
        marksOpacity.set(withTiming(1, quickFade));
      }
      placed.current = true;
      dropPrevRange();
      return;
    }
    for (const [v, to] of pairs.slice(1)) v.set(withSpring(to, spring('spatialDefault')));
    // A spring cancelled by the next range change reports finished = false and keeps both windows.
    sx.set(
      withSpring(target.sx, spring('spatialDefault'), (finished) => {
        'worklet';
        if (finished) scheduleOnRN(dropPrevRange);
      }),
    );
  }, [width, target.sx, target.sy, target.tx, target.ty, reduced, sx, sy, tx, ty, marksOpacity]);

  // Label crossfade.
  const labelsIn = useSharedValue(1);
  const labelsShown = useRef(false);
  const labelsFor = useRef(`${layer.key}:${width}`);
  useEffect(() => {
    const now = `${layer.key}:${width}`;
    if (!width || !labelsShown.current) {
      labelsShown.current = !!width;
      labelsFor.current = now;
      return;
    }
    // A hidden tab showing again re-runs this effect with nothing new to crossfade.
    if (labelsFor.current === now) return;
    labelsFor.current = now;
    labelsIn.set(0);
    labelsIn.set(
      withTiming(1, quickFade, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(dropPrev);
      }),
    );
  }, [layer.key, width, labelsIn]);
  const labelsOut = useDerivedValue(() => 1 - labelsIn.get());

  // Scrub: the selection lives on the UI thread and reaches JS only when the mark changes.
  // Kept as a date, so a data change (new entry, unit switch) never moves it to another mark.
  const [selDate, setSelDate] = useState<string | null>(null);
  const [selRange, setSelRange] = useState(range);
  if (selRange !== range) {
    setSelRange(range);
    setSelDate(null);
  }
  const selIdx = useSharedValue(-1);
  const scrub = useSharedValue(0);
  useEffect(() => {
    selIdx.set(-1);
    scrub.set(0);
  }, [range, selIdx, scrub]);

  const markX = marks.map((k) => k.x);
  const markY = marks.map((k) => k.y);
  const markDate = marks.map((k) => k.date);
  const sel = selDate === null ? -1 : markDate.indexOf(selDate);
  // The selected day left the marks (deleted, or outside a new data set): clear it.
  if (selDate !== null && sel < 0) setSelDate(null);
  // Re-resolve the UI-thread index when the marks change under a selection, or drop it with them.
  useEffect(() => {
    selIdx.set(sel);
  }, [sel, selIdx]);
  const pick = (x: number) => {
    'worklet';
    const i = nearestIndex(markX, (x - tx.get()) / sx.get());
    if (i === selIdx.get()) return;
    selIdx.set(i);
    scheduleOnRN(setSelDate, i < 0 ? null : markDate[i]);
  };
  const showMarker = () => {
    'worklet';
    scrub.set(withTiming(1, quickFade));
  };
  const release = () => {
    'worklet';
    scrub.set(
      withDelay(
        SCRUB_HOLD,
        withTiming(0, quickFade, (finished) => {
          'worklet';
          if (!finished) return;
          selIdx.set(-1);
          scheduleOnRN(setSelDate, null);
        }),
        ReduceMotion.Never,
      ),
    );
  };
  const pan = usePanGesture({
    testID: 'chart-scrub-pan',
    activeOffsetX: [-8, 8],
    failOffsetY: [-8, 8],
    onActivate: (e) => {
      'worklet';
      showMarker();
      pick(e.x);
    },
    onUpdate: (e) => {
      'worklet';
      pick(e.x);
    },
    onDeactivate: () => {
      'worklet';
      release();
    },
  });
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      showMarker();
      pick(e.x);
      release();
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const selected = sel >= 0 ? marks[sel] : null;
  const selection: Selection | null = selected && {
    date: selected.date,
    span: selected.span,
    value: selected.value,
    line: selected.line,
    ...(mode === 'bars' && { hit: selected.hit }),
  };

  const onAction = (name: string) => {
    const dir = name === 'increment' ? 1 : name === 'decrement' ? -1 : 0;
    if (!dir || !marks.length) return;
    // At rest the latest mark is the current one (the resting readout shows it).
    const i = stepIndex(sel < 0 ? marks.length - 1 : sel, dir, marks.length);
    setSelDate(markDate[i]);
    selIdx.set(i);
    scrub.set(withTiming(1, quickFade));
  };

  // Now-dot landing (dashboard.md §8 #5, springs per DESIGN.md §4.10).
  const landT = useSharedValue(1);
  const dotScale = useSharedValue(1);
  const dotOpacity = useSharedValue(1);
  const landKey = land?.key;
  const landDelay = land?.delay ?? 0;
  const lastLand = useRef(landKey);
  useEffect(() => {
    if (lastLand.current === landKey) return;
    lastLand.current = landKey;
    if (reduced) return;
    landT.set(0);
    landT.set(withDelay(landDelay, withSpring(1, spring('spatialDefault'))));
    dotScale.set(0.4);
    dotScale.set(withDelay(landDelay, withSpring(1, spring('spatialDefault'))));
    dotOpacity.set(0);
    dotOpacity.set(withDelay(landDelay, withSpring(1, spring('effectsDefault'))));
  }, [landKey, landDelay, reduced, landT, dotScale, dotOpacity]);

  const readout =
    state === 'empty' ? null : state === 'one' && !selection ? (
      <Text className="font-sans text-body-sm text-text-secondary">{onePointText}</Text>
    ) : (
      renderReadout(selection)
    );
  const plotMessage = state === 'empty' ? emptyText : state === 'emptyRange' ? emptyRangeText : null;

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={a11yLabel}
      accessibilityValue={{ text: a11yValue(selection) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onAction(e.nativeEvent.actionName)}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View className="min-h-8 justify-center">{readout}</View>
      <GestureDetector gesture={gesture}>
        <View style={{ height: PLOT + X_ROW }}>
          {width > 0 && (
            <Canvas style={{ width, height: PLOT + X_ROW }}>
              {layers.prev && layers.prev.key !== layer.key && (
                <Frame layer={layers.prev} opacity={labelsOut} m={m} width={width} font={font} c={c} />
              )}
              <Frame layer={layer} opacity={labelsIn} m={m} width={width} font={font} c={c} />
              {(state === 'empty' || state === 'emptyRange') && (
                <Line p1={vec(0, EMPTY_BASELINE)} p2={vec(width, EMPTY_BASELINE)} color={c.line} strokeWidth={stroke.hairline} />
              )}
              {state === 'empty' && (
                <Circle
                  cx={width - NOW_R - 1}
                  cy={EMPTY_BASELINE}
                  r={NOW_R - 1}
                  color={c.outline}
                  style="stroke"
                  strokeWidth={2}
                />
              )}
              {showMarks && (
                <Group opacity={marksOpacity} clip={{ x: 0, y: 0, width, height: PLOT }}>
                  {state === 'data' && mode === 'line' && (
                    <Dots marks={marks} m={m} size={range === '1W' ? 6 : 4} color={c['data-raw']} />
                  )}
                  {mode === 'bars' && <BarMarks marks={marks} m={m} quiet={c['data-quiet']} hit={c.positive} />}
                  {basePath && (
                    <TrendLine
                      base={basePath}
                      m={m}
                      casing={mode === 'bars' ? c.surface : null}
                      color={c.data}
                      trim={trim}
                      scrub={scrub}
                      landT={landT}
                    />
                  )}
                  {state === 'data' && mode === 'points' && <Dots marks={marks} m={m} size={6} color={c.data} />}
                  <NowDot
                    point={nowPoint!}
                    m={m}
                    scale={dotScale}
                    opacity={dotOpacity}
                    color={c['now-dot']}
                    casing={c.surface}
                  />
                  <Marker markX={markX} markY={markY} index={selIdx} m={m} opacity={scrub} color={c['chart-scrub']} casing={c.surface} />
                </Group>
              )}
            </Canvas>
          )}
          {plotMessage && (
            <View
              className="absolute inset-x-0 top-0 items-center justify-center px-4"
              style={{ height: EMPTY_BASELINE }}
              pointerEvents="none"
            >
              <Text className="text-center font-sans text-body-sm text-text-secondary">{plotMessage}</Text>
            </View>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

type Colors = (typeof colors)['dark'];

// Gridlines and the goal line follow the matrix; labels sit at their target places. One per tick set.
function Frame({
  layer,
  opacity,
  m,
  width,
  font,
  c,
}: {
  layer: Layer;
  opacity: SharedValue<number>;
  m: M;
  width: number;
  font: SkFont | null;
  c: Colors;
}) {
  const { ticks, goalLine } = layer;
  const grid = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    for (const t of ticks) {
      const y = m.sy.get() * t + m.ty.get();
      b.moveTo(0, y).lineTo(width, y);
    }
    return b.build();
  });
  const goalY = useDerivedValue(() => (goalLine === null ? -10 : m.sy.get() * goalLine + m.ty.get()));
  const goalP1 = useDerivedValue(() => vec(0, goalY.get()));
  const goalP2 = useDerivedValue(() => vec(width, goalY.get()));
  return (
    <Group opacity={opacity}>
      <Path path={grid} style="stroke" strokeWidth={stroke.hairline} color={c.line} />
      {goalLine !== null && (
        <Line p1={goalP1} p2={goalP2} color={c['chart-goal']} strokeWidth={stroke.goal} strokeCap="round">
          <DashPathEffect intervals={stroke.goalDash} />
        </Line>
      )}
      {font &&
        layer.labels.map((l, i) => (
          <SkiaText key={i} x={l.x} y={l.y} text={l.text} font={font} color={l.goal ? c['chart-goal'] : c['text-secondary']} />
        ))}
    </Group>
  );
}

function usePixelPath(base: SkPath, m: M) {
  return useDerivedValue(() => {
    const matrix = Skia.Matrix().translate(m.tx.get(), m.ty.get()).scale(m.sx.get(), m.sy.get());
    return Skia.PathBuilder.MakeFromPath(base).transform(matrix).build();
  });
}

// Trend / average / waist line. Transformed geometry, so the stroke stays 3 dp at any zoom.
function TrendLine({
  base,
  m,
  casing,
  color,
  trim,
  scrub,
  landT,
}: {
  base: SkPath;
  m: M;
  casing: string | null;
  color: string;
  trim: [Point, Point] | null; // previous and latest point: the gap and the landing work on the last segment
  scrub: SharedValue<number>;
  landT: SharedValue<number>;
}) {
  const path = usePixelPath(base, m);
  const prev = trim?.[0];
  const last = trim?.[1];
  const end = useDerivedValue(() => {
    if (!prev || !last) return 1;
    const p = path.get();
    let total = 0;
    const it = Skia.ContourMeasureIter(p, false, 1);
    for (let k = it.next(); k; k = it.next()) total += k.length();
    if (total <= 0) return 1;
    // The gap closes while the scrub marker shows; the landing grows the last segment from the previous point.
    const full = total - DOT_GAP * (1 - scrub.get());
    const seg = Math.hypot(m.sx.get() * (last.day - prev.day), m.sy.get() * (last.value - prev.value));
    const from = total - seg;
    return Math.min(1, Math.max(0, (from + (full - from) * landT.get()) / total));
  });
  return (
    <Group>
      {casing && (
        <Path path={path} end={end} style="stroke" strokeWidth={stroke.trend + 2 * stroke.casing} strokeCap="round" strokeJoin="round" color={casing} />
      )}
      <Path path={path} end={end} style="stroke" strokeWidth={stroke.trend} strokeCap="round" strokeJoin="round" color={color} />
    </Group>
  );
}

function Dots({ marks, m, size, color }: { marks: Mark[]; m: M; size: number; color: string }) {
  const days = marks.map((k) => k.x);
  const vals = marks.map((k) => k.value);
  const points = useDerivedValue(() => days.map((d, i) => vec(m.sx.get() * d + m.tx.get(), m.sy.get() * vals[i] + m.ty.get())));
  return <Points points={points} mode="points" strokeWidth={size} strokeCap="round" color={color} />;
}

// Round-capped vertical strokes from zero; a zero day is a 2 dp dot on the baseline.
function BarMarks({ marks, m, quiet, hit }: { marks: Mark[]; m: M; quiet: string; hit: string }) {
  const xs = marks.map((k) => k.x);
  const vals = marks.map((k) => k.value);
  const hits = marks.map((k) => !!k.hit);
  const span = marks[0]?.span ?? 1;
  const barW = useDerivedValue(() => Math.max(2, Math.min(14, 0.5 * m.sx.get() * span)));
  const segments = (wantHit: boolean) => {
    'worklet';
    const out = [];
    const w = barW.get();
    const base = m.ty.get();
    for (let i = 0; i < xs.length; i++) {
      if (hits[i] !== wantHit || vals[i] <= 0) continue;
      const x = m.sx.get() * xs[i] + m.tx.get();
      const top = m.sy.get() * vals[i] + base;
      // Caps add w/2 at each end; a bar shorter than its width becomes one round dot.
      const a = Math.min(top + w / 2, (top + base) / 2);
      const b = Math.max(base - w / 2, (top + base) / 2);
      out.push(vec(x, b), vec(x, a));
    }
    return out;
  };
  const quietBars = useDerivedValue(() => segments(false));
  const hitBars = useDerivedValue(() => segments(true));
  const zeros = useDerivedValue(() => {
    const out = [];
    for (let i = 0; i < xs.length; i++) {
      if (vals[i] <= 0) out.push(vec(m.sx.get() * xs[i] + m.tx.get(), m.ty.get() - 1));
    }
    return out;
  });
  return (
    <Group>
      <Points points={quietBars} mode="lines" strokeWidth={barW} strokeCap="round" color={quiet} />
      <Points points={hitBars} mode="lines" strokeWidth={barW} strokeCap="round" color={hit} />
      <Points points={zeros} mode="points" strokeWidth={2} strokeCap="round" color={quiet} />
    </Group>
  );
}

function NowDot({
  point,
  m,
  scale,
  opacity,
  color,
  casing,
}: {
  point: Point;
  m: M;
  scale: SharedValue<number>;
  opacity: SharedValue<number>;
  color: string;
  casing: string;
}) {
  const { day, value } = point;
  const cx = useDerivedValue(() => m.sx.get() * day + m.tx.get());
  const cy = useDerivedValue(() => m.sy.get() * value + m.ty.get());
  const r = useDerivedValue(() => NOW_R * scale.get());
  const ring = useDerivedValue(() => (NOW_R + CASING) * scale.get());
  return (
    <Group opacity={opacity}>
      <Circle cx={cx} cy={cy} r={ring} color={casing} />
      <Circle cx={cx} cy={cy} r={r} color={color} />
    </Group>
  );
}

// Hairline across the plot + 8 dp dot with a 2 dp surface casing, on the selected mark.
function Marker({
  markX,
  markY,
  index,
  m,
  opacity,
  color,
  casing,
}: {
  markX: number[];
  markY: number[];
  index: SharedValue<number>;
  m: M;
  opacity: SharedValue<number>;
  color: string;
  casing: string;
}) {
  const x = useDerivedValue(() => {
    const i = index.get();
    return i < 0 || i >= markX.length ? -100 : m.sx.get() * markX[i] + m.tx.get();
  });
  const y = useDerivedValue(() => {
    const i = index.get();
    return i < 0 || i >= markY.length ? -100 : m.sy.get() * markY[i] + m.ty.get();
  });
  const p1 = useDerivedValue(() => vec(x.get(), 0));
  const p2 = useDerivedValue(() => vec(x.get(), PLOT));
  return (
    <Group opacity={opacity}>
      <Line p1={p1} p2={p2} color={color} strokeWidth={stroke.hairline} />
      <Circle cx={x} cy={y} r={4 + CASING} color={casing} />
      <Circle cx={x} cy={y} r={4} color={color} />
    </Group>
  );
}
