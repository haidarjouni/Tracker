import { Feather } from '@expo/vector-icons';
import type { ComponentRef, Ref } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated from 'react-native-reanimated';
import { goalMeta, type Goal } from '@/lib/goal';
import type { ChangeStat, WeightStats } from '@/lib/stats';
import { formatDeltaKg, formatKg, formatToGo, spokenDeltaKg, spokenKg, weightUnit, weightUnitSpoken, type Units } from '@/lib/units';
import { goalWords } from '@/features/goal/goalWords';
import { fadeIn, fadeOut } from '@/motion/transitions';
import { colors } from '@/theme/tokens';
import { StatView, type StatProps } from './StatView';

type Props = {
  stats: WeightStats;
  goal: Goal | null;
  units: Units;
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

export function WeightCard({ stats, goal, units, onEditGoal, onSetGoal, goalMetaRef, setGoalRef, animate = false, delay = 0, metaDelay = 0 }: Props) {
  const c = colors[useScheme()];
  const list = useWindowDimensions().fontScale >= 1.3;
  const { avg7, vsLastWeek, rate4w, toTarget } = stats;
  const common = { animate, delay, list };
  const u = weightUnit(units);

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

  return (
    <View className="rounded-card bg-surface p-5">
      <View className="h-12 flex-row items-center justify-between gap-x-2">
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
              className="h-12 flex-row items-center gap-x-1 rounded-full px-2"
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
    </View>
  );
}
