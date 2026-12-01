import { Feather } from '@expo/vector-icons';
import type { ComponentRef, Ref } from 'react';
import { Pressable, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import { goalMeta, type Goal } from '@/lib/goal';
import type { ChangeStat, WeightStats } from '@/lib/stats';
import { formatDeltaKg, formatKg, spokenDeltaKg, spokenKg } from '@/lib/units';
import { fadeIn, fadeOut } from '@/motion/transitions';
import { colors } from '@/theme/tokens';
import { StatView, type StatProps } from './StatView';

type Props = {
  stats: WeightStats;
  goal: Goal | null;
  onEditGoal: () => void;
  onSetGoal: () => void;
  goalMetaRef?: Ref<ComponentRef<typeof Pressable>>;
  setGoalRef?: Ref<ComponentRef<typeof Pressable>>;
  animate?: boolean;
  delay?: number; // stats
  metaDelay?: number; // goal meta
};

const EMPTY = '—';

function towardWords(stat: ChangeStat, goal: Goal | null) {
  if (!goal) return '';
  return stat.toward ? ', toward your goal' : ', away from your goal';
}

export function WeightCard({ stats, goal, onEditGoal, onSetGoal, goalMetaRef, setGoalRef, animate = false, delay = 0, metaDelay = 0 }: Props) {
  const c = colors[useColorScheme() ?? 'dark'];
  const list = useWindowDimensions().fontScale >= 1.3;
  const { avg7, vsLastWeek, rate4w, toTarget } = stats;
  const common = { animate, delay, list };

  const lead: StatProps = {
    ...common,
    label: '7-day average',
    token: 'headline',
    text: avg7 === null ? EMPTY : formatKg(avg7),
    value: avg7,
    unit: avg7 === null ? '' : 'kg',
    tone: avg7 === null ? 'secondary' : stats.avg7Toward ? 'positive' : 'text',
    subLabel: avg7 === null ? "Needs this week's data" : null,
    a11yLabel: avg7 === null ? '7-day average, not enough data yet.' : `7-day average, ${spokenKg(avg7)}.`,
  };

  const target: StatProps = {
    ...common,
    label: 'To target',
    token: 'stat',
    value: toTarget.kind === 'distance' ? toTarget.kg : null,
    ...(toTarget.kind === 'distance'
      ? { text: formatKg(toTarget.kg), unit: 'kg', tone: 'text', subLabel: 'to go', a11yLabel: `To target, ${spokenKg(toTarget.kg)} to go.` }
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
    text: stat.value === null ? EMPTY : formatDeltaKg(stat.value),
    unit: stat.value === null ? '' : unit,
    tone: stat.value === null ? 'secondary' : stat.toward ? 'positive' : 'text',
    // Plan decision 1: with no weight this week the change stats show "—" without a sub-label.
    subLabel: stat.value === null ? (avg7 === null ? null : needs) : stat.subLabel,
    a11yLabel:
      stat.value === null
        ? `${spoken}, not enough data yet.`
        : `${spoken}, ${spokenDeltaKg(stat.value)}${spokenUnit}${towardWords(stat, goal)}.`,
  });
  const vs = change(vsLastWeek, 'vs last week', 'Change versus last week', 'kg', '', "Needs last week's data");
  const rate = change(rate4w, '4-week rate', '4-week rate', 'kg/wk', ' per week', 'Needs 4 weeks of data');

  return (
    <View className="rounded-card bg-surface p-5">
      <View className="h-12 flex-row items-center justify-between gap-x-2">
        <Text role="heading" className="font-sans text-title font-semibold text-text">
          Weight
        </Text>
        {goal && (
          // Keyed on the text: a changed goal crossfades, a new or cleared one fades in or out.
          <Animated.View
            key={goalMeta(goal)}
            entering={animate ? fadeIn(metaDelay) : undefined}
            exiting={animate ? fadeOut(metaDelay) : undefined}
            className="-mr-2 shrink"
          >
            <Pressable
              ref={goalMetaRef}
              role="button"
              accessibilityLabel={`${goalMeta(goal).replace(' kg', ' kilograms')}. Edit goal.`}
              onPress={onEditGoal}
              android_ripple={{ color: `${c.text}1F` }}
              className="h-12 flex-row items-center gap-x-1 rounded-full px-2"
            >
              <Text className="shrink font-sans text-caption font-medium text-text-secondary">{goalMeta(goal)}</Text>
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
    </View>
  );
}
