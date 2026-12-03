import type { ComponentRef, Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { formatValue, unitOf, type Units } from '@/lib/units';
import type { waistPrompt } from '@/lib/waist';
import { fadeIn, fadeOut, heightChange } from '@/motion/transitions';

type Props = {
  prompt: NonNullable<ReturnType<typeof waistPrompt>>;
  units: Units;
  onLog: () => void;
  logButtonRef?: Ref<ComponentRef<typeof Pressable>>;
  animate?: boolean;
  delay?: number;
};

// Weekly waist reminder (dashboard.md W2, W6). Its entrance and exit belong to the screen; a text change
// (never -> due, a new age) crossfades here, as the log card does (W7 c).
export function WaistPromptCard({ prompt, units, onLog, logButtonRef, animate = false, delay = 0 }: Props) {
  const title = prompt.kind === 'never' ? 'Measure your waist' : 'Time to measure your waist';
  const sub =
    prompt.kind === 'never'
      ? 'Once a week is enough.'
      : `Last measured ${prompt.days} days ago: ${formatValue('waist', prompt.cm, units)} ${unitOf('waist', units)}`;
  return (
    <Animated.View layout={animate ? heightChange(delay) : undefined} className="rounded-card bg-surface p-5">
      <Animated.View
        key={`${title}|${sub}`}
        entering={animate ? fadeIn(delay) : undefined}
        exiting={animate ? fadeOut(delay) : undefined}
      >
        <Text role="heading" className="font-sans text-title font-semibold text-text">
          {title}
        </Text>
        <Text className="mt-1 font-sans text-body-sm font-normal text-text-secondary">{sub}</Text>
      </Animated.View>
      <View className="mt-4 flex-row">
        <Button ref={logButtonRef} variant="tonal" label="Log waist" onPress={onLog} />
      </View>
    </Animated.View>
  );
}
