import { Feather } from '@expo/vector-icons';
import type { ComponentRef, Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useScheme } from '@/hooks/useScheme';
import Animated from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Odometer } from '@/components/Odometer';
import { ProgressBar } from '@/components/ProgressBar';
import type { Measurement } from '@/db/measurements';
import { addDays, formatDayShort } from '@/lib/dates';
import { formatValue } from '@/lib/units';
import { fadeIn, fadeOut, heightChange } from '@/motion/transitions';
import { colors } from '@/theme/tokens';

type Props = {
  today: string;
  entries: Measurement[]; // steps, date ASC
  target: number;
  onLog: () => void;
  onEdit: () => void;
  logButtonRef?: Ref<ComponentRef<typeof Pressable>>;
  editButtonRef?: Ref<ComponentRef<typeof Pressable>>;
  animate?: boolean;
  delay?: number;
};

const n = (v: number) => formatValue('steps', v);

// Steps today (dashboard.md SP2-SP5): A not logged today, B logged, B + goal-hit row at or above target.
// Title, value row and bar keep their place; only the block under the bar and the edit icon fade.
export function StepsTodayCard({ today, entries, target, onLog, onEdit, logButtonRef, editButtonRef, animate = false, delay = 0 }: Props) {
  const c = colors[useScheme()];
  const todayEntry = entries.find((e) => e.date === today);
  const last = entries.filter((e) => e.date < today).at(-1);
  const hit = !!todayEntry && todayEntry.value >= target;
  const fade = { entering: animate ? fadeIn(delay) : undefined, exiting: animate ? fadeOut(delay) : undefined };

  const subLine = !last
    ? 'No steps logged yet.'
    : last.date === addDays(today, -1)
      ? `Yesterday: ${n(last.value)}`
      : `Last: ${n(last.value)}, ${formatDayShort(last.date)}`;

  const progressText = !todayEntry
    ? `Steps today, not logged yet. Target ${n(target)}.`
    : hit
      ? `Steps today, ${n(todayEntry.value)} of ${n(target)}, goal hit.`
      : `Steps today, ${n(todayEntry.value)} of ${n(target)}, ${Math.floor((todayEntry.value * 100) / target)} percent.`;

  return (
    <Animated.View layout={animate ? heightChange(delay) : undefined} className="rounded-card bg-surface p-5">
      <View className="-mr-3 h-12 flex-row items-center justify-between">
        <Text role="heading" className="font-sans text-title font-semibold text-text">
          Steps today
        </Text>
        {todayEntry && (
          <Animated.View key="edit" {...fade}>
            <IconButton
              ref={editButtonRef}
              icon="edit-2"
              tone="secondary"
              label={`Edit today's steps, ${n(todayEntry.value)} steps`}
              onPress={onEdit}
            />
          </Animated.View>
        )}
      </View>
      {/* The progress bar's value text carries all of this for TalkBack. */}
      <View importantForAccessibility="no-hide-descendants" className="flex-row flex-wrap items-baseline gap-x-1">
        <Odometer
          text={todayEntry ? n(todayEntry.value) : '—'}
          value={todayEntry?.value ?? null}
          token="display"
          tone={todayEntry ? 'text' : 'secondary'}
          animate={animate}
          delay={delay}
          accessibilityLabel=""
        />
        <Animated.Text
          key={`of ${target}`}
          {...fade}
          className="font-sans text-title font-semibold text-text-secondary"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          of {n(target)}
        </Animated.Text>
      </View>
      <View className="mt-3">
        <ProgressBar value={todayEntry?.value ?? 0} max={target} animate={animate} delay={delay} accessibilityLabel={progressText} />
      </View>
      {!todayEntry ? (
        <Animated.View key="A" {...fade}>
          <Animated.Text key={subLine} {...fade} className="mt-3 font-sans text-body-sm font-normal text-text-secondary">
            {subLine}
          </Animated.Text>
          <View className="mt-4">
            <Button ref={logButtonRef} variant="tonal" label="Log steps" accessibilityLabel="Log today's steps" onPress={onLog} />
          </View>
        </Animated.View>
      ) : (
        hit && (
          <Animated.View
            key="hit"
            {...fade}
            importantForAccessibility="no-hide-descendants"
            className="mt-3 flex-row items-center gap-x-1"
          >
            <Feather name="check" size={16} color={c.positive} />
            <Text className="font-sans text-label font-semibold text-positive">Goal hit</Text>
          </Animated.View>
        )
      )}
    </Animated.View>
  );
}
