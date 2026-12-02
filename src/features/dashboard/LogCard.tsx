import type { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Odometer } from '@/components/Odometer';
import type { Measurement } from '@/db/measurements';
import { relativeDay } from '@/lib/dates';
import { formatKg, spokenKg, weightUnit, type Units } from '@/lib/units';
import { fadeIn, fadeOut, heightChange } from '@/motion/transitions';

type Props = {
  today: string;
  entries: Measurement[];
  units: Units;
  onLog: () => void;
  onEdit: () => void;
  logButtonRef?: Ref<ComponentRef<typeof Pressable>>;
  editButtonRef?: Ref<ComponentRef<typeof Pressable>>;
  animate?: boolean;
  delay?: number;
};

// Entries are sorted by date ascending (listMeasurements).
export function LogCard({ today, entries, units, onLog, onEdit, logButtonRef, editButtonRef, animate = false, delay = 0 }: Props) {
  const todayEntry = entries.find((e) => e.date === today);
  const last = entries.filter((e) => e.date < today).at(-1);

  // A <-> B (and the first-run title) crossfade at `delay`; the height follows on the same delay.
  const frame = (key: string, content: ReactNode) => (
    <Animated.View layout={animate ? heightChange(delay) : undefined} className="rounded-card bg-surface p-5">
      <Animated.View
        key={key}
        entering={animate ? fadeIn(delay) : undefined}
        exiting={animate ? fadeOut(delay) : undefined}
      >
        {content}
      </Animated.View>
    </Animated.View>
  );

  if (todayEntry) {
    return frame(
      'B',
      <>
        <View className="-mr-3 h-12 flex-row items-center justify-between">
          <Text role="heading" className="font-sans text-title font-semibold text-text">
            Today&apos;s weight
          </Text>
          <IconButton
            ref={editButtonRef}
            icon="edit-2"
            tone="secondary"
            label={`Edit today's weight, ${spokenKg(todayEntry.value, units)}`}
            onPress={onEdit}
          />
        </View>
        <View className="flex-row items-baseline gap-x-1">
          <Odometer
            text={formatKg(todayEntry.value, units)}
            value={todayEntry.value}
            token="display"
            tone="text"
            animate={animate}
            delay={delay}
            accessibilityLabel={spokenKg(todayEntry.value, units)}
          />
          <Text importantForAccessibility="no" className="font-sans text-title font-semibold text-text-secondary">
            {weightUnit(units)}
          </Text>
        </View>
      </>,
    );
  }

  const first = entries.length === 0;
  return frame(
    first ? 'first' : 'A',
    <>
      <Text role="heading" className="font-sans text-title font-semibold text-text">
        {first ? 'Log your first weight' : "Today's weight"}
      </Text>
      <Text className="mt-1 font-sans text-body-sm font-normal text-text-secondary">
        {first || !last
          ? `Weight is in ${weightUnit(units)}.`
          : `Last: ${formatKg(last.value, units)} ${weightUnit(units)}, ${relativeDay(last.date, today)}`}
      </Text>
      <View className="mt-4">
        <Button ref={logButtonRef} variant="filled" wide label="Log weight" accessibilityLabel="Log today's weight" onPress={onLog} />
      </View>
    </>,
  );
}
