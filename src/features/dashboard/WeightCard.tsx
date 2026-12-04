import { Feather } from '@expo/vector-icons';
import { useState, type ComponentRef, type Ref } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated from 'react-native-reanimated';
import { Chart } from '@/chart/Chart';
import { dayIndex, toPoints } from '@/chart/days';
import { chartYScale, rangeWindow } from '@/chart/scales';
import { trendSeries } from '@/chart/series';
import type { Range, Selection } from '@/chart/types';
import { RangeTabs } from '@/components/RangeTabs';
import { addDays, formatDayShort, formatDaySpoken } from '@/lib/dates';
import { goalMeta, type Goal } from '@/lib/goal';
import type { ChangeStat, Entry, WeightStats } from '@/lib/stats';
import {
  formatDeltaKg,
  formatKg,
  formatToGo,
  formatValue,
  inUnit,
  round1,
  spokenDeltaKg,
  spokenKg,
  unitSpoken,
  weightUnit,
  weightUnitSpoken,
  type Units,
} from '@/lib/units';
import { goalWords } from '@/features/goal/goalWords';
import { fadeIn, fadeOut } from '@/motion/transitions';
import { colors } from '@/theme/tokens';
import { announce } from '@/ui/a11y';
import { Readout } from './Readout';
import { StatView, type StatProps } from './StatView';

type Props = {
  stats: WeightStats;
  entries: Entry[]; // weight, date ASC, at least one
  today: string;
  goal: Goal | null;
  units: Units;
  onEditGoal: () => void;
  onSetGoal: () => void;
  goalMetaRef?: Ref<ComponentRef<typeof Pressable>>;
  setGoalRef?: Ref<ComponentRef<typeof Pressable>>;
  animate?: boolean;
  delay?: number; // stats
  metaDelay?: number; // goal meta
  land?: { key: number; delay: number };
};

const EMPTY = '—';

const RANGES: { value: Range; label: string; a11yLabel: string }[] = [
  { value: '1W', label: '1W', a11yLabel: '1 week' },
  { value: '1M', label: '1M', a11yLabel: '1 month' },
  { value: '3M', label: '3M', a11yLabel: '3 months' },
  { value: '1Y', label: '1Y', a11yLabel: '1 year' },
  { value: 'All', label: 'All', a11yLabel: 'All time' },
];
const RANGE_WORDS: Record<Range, string> = {
  '1W': 'last week',
  '1M': 'last month',
  '3M': 'last 3 months',
  '1Y': 'last year',
  All: 'all time',
};
const EMPTY_RANGE: Record<Range, string> = {
  '1W': 'No weight entries in the last week',
  '1M': 'No weight entries in the last month',
  '3M': 'No weight entries in the last 3 months',
  '1Y': 'No weight entries in the last year',
  All: 'No weight entries yet',
};

// One precision per tick set (WC4). The epsilon absorbs d3's float steps such as 0.0999999.
export function tickDecimals(step: number): 0 | 1 | 2 {
  return step >= 1 - 1e-9 ? 0 : step >= 0.1 - 1e-9 ? 1 : 2;
}
const r1 = (v: number) => round1(v).toFixed(1);

function towardWords(stat: ChangeStat, goal: Goal | null) {
  if (!goal) return '';
  return stat.toward ? ', toward your goal' : ', away from your goal';
}

export function WeightCard({ stats, entries, today, goal, units, onEditGoal, onSetGoal, goalMetaRef, setGoalRef, animate = false, delay = 0, metaDelay = 0, land }: Props) {
  const c = colors[useScheme()];
  const list = useWindowDimensions().fontScale >= 1.3;
  const { avg7, vsLastWeek, rate4w, toTarget } = stats;
  const common = { animate, delay, list };
  const u = weightUnit(units);
  // Memory only: survives tab switches, resets when the card unmounts.
  const [range, setRange] = useState<Range>('1M');

  const lead: StatProps = {
    ...common,
    label: '7-day average',
    token: 'headline',
    text: avg7 === null ? EMPTY : formatKg(avg7, units),
    value: avg7,
    unit: avg7 === null ? '' : u,
    tone: avg7 === null ? 'secondary' : stats.avg7Toward ? 'positive' : 'text',
    subLabel: avg7 === null ? "Needs this week's data" : null,
    a11yLabel: avg7 === null ? '7-day average, not enough data yet.' : `7-day average, ${spokenKg(avg7, units)}.`,
  };

  // The difference of the two rounded numbers on screen, so 82.6 and 78.0 always read 4.6 to go.
  const toGo = avg7 !== null && goal ? formatToGo(avg7, goal.targetKg, units) : '';
  const target: StatProps = {
    ...common,
    label: 'To target',
    token: 'stat',
    value: toTarget.kind === 'distance' ? toTarget.value : null,
    ...(toTarget.kind === 'distance'
      ? { text: toGo, unit: u, tone: 'text', subLabel: 'to go', a11yLabel: `To target, ${toGo} ${weightUnitSpoken(units)} to go.` }
      : toTarget.kind === 'reached'
        ? { text: 'Reached', unit: '', tone: 'positive', subLabel: null, icon: 'check', a11yLabel: 'To target, reached.' }
        : toTarget.kind === 'noData'
          ? { text: EMPTY, unit: '', tone: 'secondary', subLabel: null, a11yLabel: 'To target, not enough data yet.' }
          : {
              text: EMPTY,
              unit: '',
              tone: 'secondary',
              subLabel: null,
              subLink: { label: 'Set a goal', onPress: onSetGoal },
              subLinkRef: setGoalRef,
              a11yLabel: 'To target, no goal set.',
            }),
  } as StatProps;

  const change = (stat: ChangeStat, label: string, spoken: string, unit: string, spokenUnit: string, needs: string): StatProps => ({
    ...common,
    label,
    token: 'stat',
    value: stat.value,
    text: stat.value === null ? EMPTY : formatDeltaKg(stat.value, units),
    unit: stat.value === null ? '' : unit,
    tone: stat.value === null ? 'secondary' : stat.toward ? 'positive' : 'text',
    // Plan decision 1: with no weight this week the change stats show "—" without a sub-label.
    subLabel: stat.value === null ? (avg7 === null ? null : needs) : stat.subLabel,
    a11yLabel:
      stat.value === null
        ? `${spoken}, not enough data yet.`
        : `${spoken}, ${spokenDeltaKg(stat.value, units)}${spokenUnit}${towardWords(stat, goal)}.`,
  });
  const vs = change(vsLastWeek, 'vs last week', 'Change versus last week', u, '', "Needs last week's data");
  const rate = change(rate4w, '4-week rate', '4-week rate', `${u}/wk`, ' per week', 'Needs 4 weeks of data');

  // Chart data in the display unit: dots rounded as shown, the trend converted from kg without rounding (WC4).
  const kgPoints = toPoints(entries);
  const values = kgPoints.map((p) => ({ ...p, value: Number(formatValue('weight', p.value, units)) }));
  const line = trendSeries(kgPoints).map((p) => ({ ...p, value: inUnit('weight', p.value, units) }));
  const goalShown = goal ? Number(formatValue('weight', goal.targetKg, units)) : null;
  const spokenU = unitSpoken('weight', units);
  const goalText = goal ? formatKg(goal.targetKg, units) : '';
  const latest = values.at(-1);
  const trendAtLatest = values.length > 1 ? line.at(-1)?.value : undefined;

  // Same window and filter as Chart.tsx, so the page's tick step equals the engine's.
  const inRange = (r: Range) => {
    const win = rangeWindow(r, today, values[0]?.date ?? null);
    const [s, e] = [dayIndex(win.start), dayIndex(win.end)];
    const within = (p: { day: number }) => p.day >= s && p.day <= e;
    return { vis: values.filter(within), lineVis: line.filter(within) };
  };
  const { vis, lineVis } = inRange(range);
  const ticks = chartYScale('line', vis.map((p) => p.value), lineVis.map((p) => p.value), goalShown, vis.length > 0).ticks;
  const decimals = tickDecimals(ticks.length >= 2 ? ticks[1] - ticks[0] : 1);

  const chartLabel = (r: Range) => {
    const { vis: v, lineVis: l } = inRange(r);
    const head = `Weight, ${RANGE_WORDS[r]}.`;
    if (v.length === 0) return `${head} No entries in this range.`;
    const goalSentence = goal ? ` Goal ${goalText} ${spokenU}.` : '';
    if (v.length === 1) return `${head} One entry, ${r1(v[0].value)} ${spokenU}.${goalSentence}`;
    const [from, to] = [round1(l[0].value), round1(l.at(-1)!.value)];
    const diff = round1(to - from);
    const change = diff < 0 ? `down ${(-diff).toFixed(1)}` : diff > 0 ? `up ${diff.toFixed(1)}` : 'no change';
    return `${head} Trend from ${from.toFixed(1)} to ${to.toFixed(1)} ${spokenU}, ${change}.${goalSentence}`;
  };

  const chooseRange = (r: Range) => {
    setRange(r);
    announce(chartLabel(r));
  };

  const restingWhen = (spoken: boolean) =>
    !latest
      ? ''
      : latest.date === today
        ? 'Today'
        : latest.date === addDays(today, -1)
          ? 'Yesterday'
          : spoken
            ? `Latest, ${formatDaySpoken(latest.date)}`
            : `Latest ${formatDayShort(latest.date)}`;

  const trendPart = (t: number | null | undefined) => (t == null ? [] : [{ text: `trend ${r1(t)}`, tone: 'text' as const }]);
  const renderReadout = (sel: Selection | null) =>
    sel ? (
      <Readout
        when={formatDayShort(sel.date)}
        parts={[{ text: `${sel.value.toFixed(1)} ${u}`, tone: 'text' }, ...trendPart(values.length > 1 ? sel.line : null)]}
      />
    ) : latest ? (
      <Readout when={restingWhen(false)} parts={[{ text: `${latest.value.toFixed(1)} ${u}`, tone: 'text' }, ...trendPart(trendAtLatest)]} />
    ) : null;

  const a11yValue = (sel: Selection | null) => {
    const trend = (t: number | null | undefined) => (t == null ? '' : `, trend ${r1(t)}`);
    if (sel) return `${formatDaySpoken(sel.date)}, ${sel.value.toFixed(1)} ${spokenU}${trend(values.length > 1 ? sel.line : null)}`;
    return latest ? `${restingWhen(true)}, ${latest.value.toFixed(1)} ${spokenU}${trend(trendAtLatest)}` : '';
  };

  return (
    <View className="rounded-card bg-surface p-5">
      <View className="min-h-12 flex-row items-center justify-between gap-x-2">
        <Text role="heading" className="font-sans text-title font-semibold text-text">
          Weight
        </Text>
        {goal && (
          // Keyed on the text: a changed goal crossfades, a new or cleared one fades in or out.
          <Animated.View
            key={goalMeta(goal, units)}
            entering={animate ? fadeIn(metaDelay) : undefined}
            exiting={animate ? fadeOut(metaDelay) : undefined}
            className="-mr-2 shrink"
          >
            <Pressable
              ref={goalMetaRef}
              role="button"
              accessibilityLabel={`Goal: ${goalWords(goal, units, true)}. Edit goal.`}
              onPress={onEditGoal}
              android_ripple={{ color: `${c.text}1F` }}
              className="min-h-12 flex-row items-center gap-x-1 rounded-full px-2"
            >
              <Text className="shrink font-sans text-caption font-medium text-text-secondary">{goalMeta(goal, units)}</Text>
              <Feather name="chevron-right" size={16} color={c['text-secondary']} />
            </Pressable>
          </Animated.View>
        )}
      </View>
      {list ? (
        <View className="mt-2">
          {[lead, target, vs, rate].map((s) => (
            <StatView key={s.label} {...s} />
          ))}
        </View>
      ) : (
        <View className="mt-2 gap-y-3">
          <View className="flex-row gap-x-3">
            <StatView {...lead} />
            <StatView {...target} />
          </View>
          <View className="flex-row gap-x-3">
            <StatView {...vs} />
            <StatView {...rate} />
          </View>
        </View>
      )}
      <View className="mt-5">
        <RangeTabs items={RANGES} value={range} onChange={chooseRange} accessibilityLabel="Weight chart range" />
      </View>
      <View className="mt-3">
        {/* Keyed on today and units: a midnight rollover or a unit switch remounts instead of zooming. */}
        <Chart
          key={`${today}|${units}`}
          mode="line"
          range={range}
          today={today}
          values={values}
          line={line}
          goal={goalShown}
          goalLabel={goal ? `Goal ${goalText} ${u}` : undefined}
          formatTick={(v) => v.toFixed(decimals)}
          renderReadout={renderReadout}
          a11yLabel={chartLabel(range)}
          a11yValue={a11yValue}
          emptyText="Your trend line starts with your first entry."
          emptyRangeText={EMPTY_RANGE[range]}
          onePointText="Log a few more days to see your trend."
          land={land}
        />
      </View>
    </View>
  );
}
