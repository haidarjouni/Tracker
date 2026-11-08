import { MotionView } from '@/components/ui/Motion';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { IconButton } from '@/components/ui/IconButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAppTheme } from '@/theme/AppThemeProvider';
import {
  filterWeightPoints,
  weightValue,
  type WeightPoint,
  type WeightRange,
} from '../performance';

export function ExerciseWeightChart({
  points,
  unit,
  now,
}: {
  points: readonly WeightPoint[];
  unit: 'kg' | 'lb';
  now?: number;
}) {
  const { colors } = useAppTheme();
  const [openedAt] = useState(Date.now);
  const referenceTime = now ?? openedAt;
  const [range, setRange] = useState<WeightRange>('3m');
  const [selection, setSelection] = useState<{
    key: string;
    index: number;
  } | null>(null);
  const visible = useMemo(
    () => filterWeightPoints(points, range, referenceTime),
    [points, range, referenceTime],
  );
  const dataKey = `${range}:${unit}:${visible.map((point) => `${point.sessionId}/${point.completedAt}/${point.weightKg}`).join('|')}`;
  const index =
    selection?.key === dataKey
      ? Math.min(selection.index, visible.length - 1)
      : visible.length - 1;
  const selected = visible[index];
  const minTime = visible[0]?.completedAt ?? 0;
  const maxTime = visible.at(-1)?.completedAt ?? 1;
  const maxWeight =
    Math.max(1, ...visible.map((point) => weightValue(point.weightKg, unit))) *
    1.1;
  const x = (time: number) =>
    maxTime === minTime
      ? 150
      : 12 + ((time - minTime) / (maxTime - minTime)) * 276;
  const y = (kg: number) => 140 - (weightValue(kg, unit) / maxWeight) * 124;
  const path = visible
    .map(
      (point, position) =>
        `${position ? 'L' : 'M'}${x(point.completedAt)},${y(point.weightKg)}`,
    )
    .join(' ');
  return (
    <MotionView
      transitionKey={dataKey}
      className="motion-colors gap-3 rounded-3xl border border-border-default bg-surface-raised p-5"
    >
      <Text
        accessibilityRole="header"
        className="motion-colors font-body-semibold text-base text-foreground"
      >
        Heaviest weight
      </Text>
      <Text className="motion-colors font-body text-sm text-muted">
        Highest external load in each completed workout
      </Text>
      <SegmentedControl
        label="Weight history range"
        options={[
          { value: '3m', label: '3 months' },
          { value: 'year', label: 'Year' },
          { value: 'all', label: 'All time' },
        ]}
        value={range}
        onChange={setRange}
      />
      {!selected ? (
        <View className="gap-2 py-4">
          <Text className="motion-colors font-body-semibold text-sm text-foreground">
            No weight history yet
          </Text>
          <Text className="motion-colors font-body text-sm text-muted">
            Completed workout weights will appear here when workout logging is
            available.
          </Text>
        </View>
      ) : (
        <>
          <Text className="motion-colors font-mono-bold text-3xl text-foreground">
            {weightValue(selected.weightKg, unit).toLocaleString(undefined, {
              maximumFractionDigits: 1,
            })}{' '}
            {unit}
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            className="motion-colors font-body text-sm text-muted"
          >
            {new Date(selected.completedAt).toLocaleString()} · Workout{' '}
            {index + 1} of {visible.length}
          </Text>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Heaviest weight chart, ${visible.length} workouts. Selected ${weightValue(selected.weightKg, unit).toFixed(1)} ${unit}. Use previous and next workout controls to inspect points.`}
          >
            <Text className="motion-colors font-body text-xs text-muted">
              {maxWeight.toFixed(1)} {unit}
            </Text>
            <Svg
              width="100%"
              height={160}
              viewBox="0 0 300 160"
              accessible={false}
            >
              {[16, 78, 140].map((value) => (
                <Line
                  key={value}
                  x1={12}
                  x2={288}
                  y1={value}
                  y2={value}
                  stroke={colors.border.default}
                />
              ))}
              <Path
                d={path}
                fill="none"
                stroke={colors.accent}
                strokeWidth={2}
              />
              {visible.map((point, position) => (
                <Circle
                  key={point.sessionId}
                  cx={x(point.completedAt)}
                  cy={y(point.weightKg)}
                  r={position === index ? 5 : 3}
                  fill={colors.accent}
                />
              ))}
            </Svg>
            <View className="flex-row justify-between gap-2">
              <Text className="motion-colors font-body text-xs text-muted">
                {new Date(minTime).toLocaleDateString()}
              </Text>
              <Text className="motion-colors font-body text-xs text-muted">
                {new Date(maxTime).toLocaleDateString()}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center justify-between gap-2">
            <IconButton
              icon="left"
              label="Previous workout weight"
              disabled={index <= 0}
              onPress={() => setSelection({ key: dataKey, index: index - 1 })}
            />
            <Text className="motion-colors font-body text-sm text-muted">
              Inspect workout
            </Text>
            <IconButton
              icon="right"
              label="Next workout weight"
              disabled={index >= visible.length - 1}
              onPress={() => setSelection({ key: dataKey, index: index + 1 })}
            />
          </View>
        </>
      )}
    </MotionView>
  );
}
