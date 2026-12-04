import { Feather } from '@expo/vector-icons';
import { useState, type ComponentRef, type Ref } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated from 'react-native-reanimated';
import { RangeTabs } from '@/components/RangeTabs';
import type { Measurement } from '@/db/measurements';
import { Chart } from '@/chart/Chart';
import { dayIndex, toPoints } from '@/chart/days';
import { rangeWindow } from '@/chart/scales';
import { trendSeries } from '@/chart/series';
import type { Range, Selection } from '@/chart/types';
import { addDays, formatDayShort, formatDaySpoken } from '@/lib/dates';
import type { StepsStats } from '@/lib/stats';
import { formatSignedSteps, formatValue, spokenSignedSteps } from '@/lib/units';
import { fadeIn, fadeOut } from '@/motion/transitions';
import { announce } from '@/ui/a11y';
import { colors } from '@/theme/tokens';
import { StatView, type StatProps } from './StatView';

type Props = {
  today: string;
  entries: Measurement[]; // steps, date ASC, at least one
  target: number;
  stats: StepsStats;
  onEditTarget: () => void;
  targetMetaRef?: Ref<ComponentRef<typeof Pressable>>;
  animate?: boolean;
  delay?: number; // stats
  metaDelay?: number; // target meta
  land?: { key: number; delay: number };
};

const EMPTY = '—';
const n = (v: number) => formatValue('steps', v);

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
  '1W': 'No steps logged in the last week',
  '1M': 'No steps logged in the last month',
  '3M': 'No steps logged in the last 3 months',
  '1Y': 'No steps logged in the last year',
  All: 'No steps logged yet',
};

// Dates as UTC noon so the device zone never shifts the day (same rule as lib/dates).
const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)).replace(/,/g, '');

// Steps card (dashboard.md SP2, SP3, SP11): header with target meta, three stats, range tabs, bars chart.
export function StepsCard({ today, entries, target, stats, onEditTarget, targetMetaRef, animate = false, delay = 0, metaDelay = 0, land }: Props) {
  const c = colors[useScheme()];
  const list = useWindowDimensions().fontScale >= 1.3;
  // Memory only: survives tab switches, resets on app restart.
  const [range, setRange] = useState<Range>('1M');
  const { avg7, avg7Hit, vsLastWeek, goalHit } = stats;
  const common = { animate, delay, list };

  const lead: StatProps = {
    ...common,
    label: '7-day average',
    token: 'headline',
    text: avg7 === null ? EMPTY : n(avg7),
    value: avg7,
    unit: avg7 === null ? '' : 'steps',
    tone: avg7 === null ? 'secondary' : avg7Hit ? 'positive' : 'text',
    subLabel: avg7 === null ? "Needs this week's data" : null,
    a11yLabel:
      avg7 === null
        ? '7-day average, not enough data yet.'
        : `7-day average, ${n(avg7)} steps${avg7Hit ? ', at or above your target' : ''}.`,
  };
  const hit: StatProps = {
    ...common,
    label: 'Goal hit',
    token: 'stat',
    text: String(goalHit),
    value: goalHit,
    unit: 'of 7',
    tone: 'text',
    subLabel: 'last 7 days',
    a11yLabel: `Goal hit, ${goalHit} of the last 7 days.`,
  };
  const vs: StatProps = {
    ...common,
    label: 'vs last week',
    token: 'stat',
    text: vsLastWeek === null ? EMPTY : formatSignedSteps(vsLastWeek),
    value: vsLastWeek,
    unit: '',
    tone: vsLastWeek === null ? 'secondary' : vsLastWeek > 0 ? 'positive' : 'text',
    // With nothing this week the change shows "—" without a sub-label, as the weight card.
    subLabel: vsLastWeek !== null ? 'steps a day' : avg7 === null ? null : "Needs last week's data",
    a11yLabel:
      vsLastWeek === null
        ? 'Change versus last week, not enough data yet.'
        : `Change versus last week, ${vsLastWeek === 0 ? 'no change' : `${spokenSignedSteps(vsLastWeek)} a day`}.`,
  };

  // Chart data.
  const values = toPoints(entries);
  const line = trendSeries(values);
  const latest = values.at(-1);
  const avgAtLatest = line.at(-1)?.value;

  const summary = (r: Range) => {
    const win = rangeWindow(r, today, values[0]?.date ?? null);
    const inWin = values.filter((p) => p.date >= win.start && p.date <= win.end);
    const head = `Steps, ${RANGE_WORDS[r]}.`;
    if (inWin.length === 0) return `${head} No steps logged in this range. Target ${n(target)} steps.`;
    const days = dayIndex(win.end) - dayIndex(win.start) + 1;
    const mean = inWin.reduce((s, p) => s + p.value, 0) / inWin.length;
    const hits = inWin.filter((p) => p.value >= target).length;
    return `${head} Average ${n(mean)} steps a day. Goal hit on ${hits} of ${days} days. Target ${n(target)} steps.`;
  };

  const chooseRange = (r: Range) => {
    setRange(r);
    announce(summary(r));
  };

  const restingWhen = (spoken: boolean) =>
    !latest
      ? ''
      : latest.date === today
        ? 'Today'
        : latest.date === addDays(today, -1)
          ? 'Yesterday'
          : spoken
            ? formatDaySpoken(latest.date)
            : `Latest ${formatDayShort(latest.date)}`;

  // Bars: day (span 1), ISO week (span 7) or month.
  const period = (sel: Selection, spoken: boolean) =>
    sel.span === 1
      ? spoken
        ? formatDaySpoken(sel.date)
        : formatDayShort(sel.date)
      : sel.span === 7
        ? `Week of ${spoken ? formatDaySpoken(sel.date) : fmt(sel.date, { day: 'numeric', month: 'short' })}`
        : fmt(sel.date, { month: spoken ? 'long' : 'short', year: 'numeric' });
  // Ceil: a period mean of 9,999.6 misses 10,000, so it must never read "0 below target".
  const status = (sel: Selection) => (sel.hit ? 'Goal hit' : `${n(Math.ceil(target - sel.value))} below target`);
  const amount = (sel: Selection) => (sel.span === 1 ? `${n(sel.value)} steps` : `${n(sel.value)} a day`);

  const renderReadout = (sel: Selection | null) =>
    sel ? (
      <Readout
        when={period(sel, false)}
        parts={[
          { text: amount(sel), tone: 'text' },
          { text: status(sel), tone: sel.hit ? 'positive' : 'secondary' },
        ]}
      />
    ) : latest ? (
      <Readout
        when={restingWhen(false)}
        parts={[
          { text: `${n(latest.value)} steps`, tone: 'text' },
          ...(avgAtLatest === undefined ? [] : [{ text: `avg ${n(avgAtLatest)}`, tone: 'text' as const }]),
        ]}
      />
    ) : null;

  const a11yValue = (sel: Selection | null) =>
    sel
      ? `${period(sel, true)}, ${sel.span === 1 ? `${n(sel.value)} steps` : `${n(sel.value)} steps a day`}, ${status(sel).toLowerCase()}`
      : latest
        ? `${restingWhen(true)}, ${n(latest.value)} steps${avgAtLatest === undefined ? '' : `, average ${n(avgAtLatest)}`}`
        : '';

  return (
    <View className="rounded-card bg-surface p-5">
      <View className="h-12 flex-row items-center justify-between gap-x-2">
        <Text role="heading" className="font-sans text-title font-semibold text-text">
          Steps
        </Text>
        {/* Keyed on the text: a changed target crossfades. */}
        <Animated.View
          key={target}
          entering={animate ? fadeIn(metaDelay) : undefined}
          exiting={animate ? fadeOut(metaDelay) : undefined}
          className="-mr-2 shrink"
        >
          <Pressable
            ref={targetMetaRef}
            role="button"
            accessibilityLabel={`Daily steps target: ${n(target)} steps. Edit target.`}
            onPress={onEditTarget}
            android_ripple={{ color: `${c.text}1F` }}
            className="h-12 flex-row items-center gap-x-1 rounded-full px-2"
          >
            <Text className="shrink font-sans text-caption font-medium text-text-secondary">Target: {n(target)}</Text>
            <Feather name="chevron-right" size={16} color={c['text-secondary']} />
          </Pressable>
        </Animated.View>
      </View>
      {list ? (
        <View className="mt-2">
          {[lead, hit, vs].map((s) => (
            <StatView key={s.label} {...s} />
          ))}
        </View>
      ) : (
        <View className="mt-2 gap-y-3">
          <View className="flex-row gap-x-3">
            <StatView {...lead} />
            <StatView {...hit} />
          </View>
          <View className="flex-row gap-x-3">
            <StatView {...vs} />
            <View className="flex-1" />
          </View>
        </View>
      )}
      <View className="mt-5">
        <RangeTabs items={RANGES} value={range} onChange={chooseRange} accessibilityLabel="Steps chart range" />
      </View>
      <View className="mt-3">
        {/* Keyed on today: a midnight rollover remounts instead of zooming one day. */}
        <Chart
          key={today}
          mode="bars"
          range={range}
          today={today}
          values={values}
          line={line}
          goal={target}
          goalLabel={`Target ${n(target)}`}
          formatTick={n}
          renderReadout={renderReadout}
          a11yLabel={summary(range)}
          a11yValue={a11yValue}
          emptyText="Log steps to see your daily bars."
          emptyRangeText={EMPTY_RANGE[range]}
          onePointText="Log a few more days to see your average."
          land={land}
        />
      </View>
    </View>
  );
}

type Part = { text: string; tone: 'text' | 'positive' | 'secondary' };
const TONE = { text: 'text-text', positive: 'text-positive', secondary: 'text-text-secondary' };

// Readout row: caption date part, body-sm 600 tabular values (DESIGN.md §6 type table).
function Readout({ when, parts }: { when: string; parts: Part[] }) {
  return (
    <Text className="font-sans text-caption font-medium text-text-secondary">
      {when}
      {parts.map((p) => (
        <Text key={p.text}>
          {' · '}
          <Text className={`font-sans text-body-sm font-semibold ${TONE[p.tone]}`} style={{ fontVariant: ['tabular-nums'] }}>
            {p.text}
          </Text>
        </Text>
      ))}
    </Text>
  );
}
