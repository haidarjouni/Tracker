import { Feather } from '@expo/vector-icons';
import { useState, type ComponentRef, type Ref } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated from 'react-native-reanimated';
import { Chart } from '@/chart/Chart';
import { dayIndex, toPoints } from '@/chart/days';
import { rangeWindow } from '@/chart/scales';
import type { Range, Selection } from '@/chart/types';
import { IconButton } from '@/components/IconButton';
import { RangeTabs } from '@/components/RangeTabs';
import { goalWords } from '@/features/goal/goalWords';
import { formatDayShort, formatDaySpoken } from '@/lib/dates';
import { waistGoalMeta, type WaistGoal } from '@/lib/goal';
import type { Entry } from '@/lib/stats';
import { formatDelta, formatToGoValue, formatValue, spokenDelta, spokenValue, unitOf, unitSpoken, type Units } from '@/lib/units';
import { waistStats } from '@/lib/waist';
import { fadeIn, fadeOut } from '@/motion/transitions';
import { colors } from '@/theme/tokens';
import { announce } from '@/ui/a11y';
import { StatView, type StatProps } from './StatView';

type Props = {
  entries: Entry[]; // waist, date ASC, at least one
  goal: WaistGoal | null;
  units: Units;
  today: string;
  onEdit: () => void;
  onEditGoal: () => void;
  titleRef?: Ref<ComponentRef<typeof Text>>;
  editRef?: Ref<ComponentRef<typeof Pressable>>;
  goalMetaRef?: Ref<ComponentRef<typeof Pressable>>;
  animate?: boolean;
  delay?: number; // stats
  metaDelay?: number; // goal tag
  land?: { key: number; delay: number };
};

const EMPTY = '—';
const RANGES: { value: Range; label: string; a11yLabel: string }[] = [
  { value: '1M', label: '1M', a11yLabel: '1 month' },
  { value: '3M', label: '3M', a11yLabel: '3 months' },
  { value: '1Y', label: '1Y', a11yLabel: '1 year' },
  { value: 'All', label: 'All', a11yLabel: 'All time' },
];
const RANGE_WORDS: Partial<Record<Range, string>> = { '1M': 'last month', '3M': 'last 3 months', '1Y': 'last year', All: 'all time' };

// "today" / "yesterday" / "9 days ago" (dashboard.md W4).
function age(date: string, today: string) {
  const days = dayIndex(today) - dayIndex(date);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

export function WaistCard({ entries, goal, units, today, onEdit, onEditGoal, titleRef, editRef, goalMetaRef, animate = false, delay = 0, metaDelay = 0, land }: Props) {
  const c = colors[useScheme()];
  const list = useWindowDimensions().fontScale >= 1.3;
  const [range, setRange] = useState<Range>('3M');
  const { latest, vsPrevious, toTarget } = waistStats(entries, goal, units);
  const u = unitOf('waist', units);
  const spokenU = unitSpoken('waist', units);
  const fmt = (cm: number) => formatValue('waist', cm, units);
  const common = { animate, delay, list };
  if (!latest) return null;
  const reached = toTarget.kind === 'reached';
  const latestAge = age(latest.date, today);

  const lead: StatProps = {
    ...common,
    label: 'Latest',
    token: 'headline',
    text: fmt(latest.cm),
    value: latest.cm,
    unit: u,
    tone: reached ? 'positive' : 'text',
    subLabel: latestAge,
    a11yLabel: `Latest waist, ${spokenValue('waist', latest.cm, units)}, measured ${latestAge}.`,
    action: (
      <IconButton ref={editRef} icon="edit-2" tone="secondary" label={`Edit latest waist, ${spokenValue('waist', latest.cm, units)}`} onPress={onEdit} />
    ),
  };

  const toGo = goal ? formatToGoValue('waist', latest.cm, goal.targetCm, units) : '';
  const target = {
    ...common,
    label: 'To target',
    token: 'stat',
    value: toTarget.kind === 'distance' ? toTarget.value : null,
    ...(toTarget.kind === 'distance'
      ? { text: toGo, unit: u, tone: 'text', subLabel: 'to go', a11yLabel: `To target, ${toGo} ${spokenU} to go.` }
      : toTarget.kind === 'reached'
        ? { text: 'Reached', unit: '', tone: 'positive', subLabel: null, icon: 'check', a11yLabel: 'To target, reached.' }
        : {
            text: EMPTY,
            unit: '',
            tone: 'secondary',
            subLabel: 'Optional, set in Settings',
            a11yLabel: 'To target, no waist goal set. Optional, set in Settings.',
          }),
  } as StatProps;

  const vs: StatProps = {
    ...common,
    label: 'vs previous',
    token: 'stat',
    value: vsPrevious.value,
    text: vsPrevious.value === null ? EMPTY : formatDelta('waist', vsPrevious.value, units),
    unit: vsPrevious.value === null ? '' : u,
    tone: vsPrevious.value === null ? 'secondary' : vsPrevious.toward ? 'positive' : 'text',
    subLabel: vsPrevious.value === null ? 'Needs a second measurement' : vsPrevious.subLabel,
    a11yLabel:
      vsPrevious.value === null
        ? 'Change versus previous measurement, needs a second measurement.'
        : `Change versus previous measurement, ${spokenDelta('waist', vsPrevious.value, units)}${
            goal ? (vsPrevious.toward ? ', toward your goal' : ', away from your goal') : ''
          }.`,
  };

  // Chart values in the display unit, rounded as shown.
  const shown = (cm: number) => Number(fmt(cm));
  const values = toPoints(entries).map((p) => ({ ...p, value: shown(p.value) }));
  const goalShown = goal ? shown(goal.targetCm) : null;

  const chartLabel = (r: Range) => {
    const win = rangeWindow(r, today, values[0]?.date ?? null);
    const inRange = values.filter((p) => p.date >= win.start && p.date <= win.end);
    const head = `Waist, ${RANGE_WORDS[r]}.`;
    if (inRange.length === 0) return `${head} No measurements in this range.`;
    const last = inRange.at(-1)!.value;
    if (inRange.length === 1) return `${head} One measurement, ${last.toFixed(1)} ${spokenU}.`;
    const first = inRange[0].value;
    const diff = Math.round((last - first) * 10) / 10;
    const change = diff < 0 ? `down ${(-diff).toFixed(1)}` : diff > 0 ? `up ${diff.toFixed(1)}` : 'no change';
    const targetWords = goal ? ` Target ${fmt(goal.targetCm)} ${spokenU}.` : '';
    return `${head} From ${first.toFixed(1)} to ${last.toFixed(1)} ${spokenU}, ${change}.${targetWords}`;
  };

  const chooseRange = (r: Range) => {
    setRange(r);
    announce(chartLabel(r));
  };

  const renderReadout = (sel: Selection | null) => {
    const date = sel ? sel.date : latest.date;
    const value = sel ? sel.value : shown(latest.cm);
    const datePart = sel ? formatDayShort(date) : date === today ? 'Today' : `Latest ${formatDayShort(date)}`;
    return (
      <Text className="font-sans text-caption font-medium text-text-secondary">
        {datePart} ·{' '}
        <Text className="font-sans text-body-sm font-semibold text-text" style={{ fontVariant: ['tabular-nums'] }}>
          {value.toFixed(1)} {u}
        </Text>
      </Text>
    );
  };

  const a11yValue = (sel: Selection | null) => {
    if (sel) return `${formatDaySpoken(sel.date)}, ${sel.value.toFixed(1)} ${spokenU}`;
    const v = `${fmt(latest.cm)} ${spokenU}`;
    return latest.date === today ? `Today, ${v}` : `Latest, ${formatDaySpoken(latest.date)}, ${v}`;
  };

  return (
    <View className="rounded-card bg-surface p-5">
      <View className="min-h-12 flex-row items-center justify-between gap-x-2">
        <Text ref={titleRef} role="heading" className="font-sans text-title font-semibold text-text">
          Waist
        </Text>
        {goal && (
          // Keyed on the text: a changed goal crossfades, a new or cleared one fades in or out.
          <Animated.View
            key={waistGoalMeta(goal, units)}
            entering={animate ? fadeIn(metaDelay) : undefined}
            exiting={animate ? fadeOut(metaDelay) : undefined}
            className="-mr-2 shrink"
          >
            <Pressable
              ref={goalMetaRef}
              role="button"
              accessibilityLabel={`Goal: ${goalWords(goal, units, true)}. Edit waist goal.`}
              onPress={onEditGoal}
              android_ripple={{ color: `${c.text}1F` }}
              className="min-h-12 flex-row items-center gap-x-1 rounded-full px-2"
            >
              <Text className="shrink font-sans text-caption font-medium text-text-secondary">{waistGoalMeta(goal, units)}</Text>
              <Feather name="chevron-right" size={16} color={c['text-secondary']} />
            </Pressable>
          </Animated.View>
        )}
      </View>
      {list ? (
        <View className="mt-2">
          {[lead, target, vs].map((s) => (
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
            <View className="flex-1" />
          </View>
        </View>
      )}
      <View className="mt-5">
        <RangeTabs items={RANGES} value={range} onChange={chooseRange} accessibilityLabel="Waist chart range" />
      </View>
      <View className="mt-3">
        <Chart
          mode="points"
          range={range}
          today={today}
          values={values}
          goal={goalShown}
          goalLabel={goal ? `Target ${fmt(goal.targetCm)} ${u}` : undefined}
          formatTick={(v) => String(Math.round(v))}
          renderReadout={renderReadout}
          a11yLabel={chartLabel(range)}
          a11yValue={a11yValue}
          emptyText="Your waist line starts with your first measurement."
          emptyRangeText={`No waist entries in the ${RANGE_WORDS[range]}`}
          onePointText="Measure again next week to start your line."
          land={land}
        />
      </View>
    </View>
  );
}
