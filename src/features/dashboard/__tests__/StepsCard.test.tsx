import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { getAnimatedStyle as getStyle } from 'react-native-reanimated';
import type { Measurement } from '@/db/measurements';
import { stepsStats } from '@/lib/stats';
import { StepsCard } from '../StepsCard';

// TS resolves Reanimated's web typings, where this test helper is declared without arguments.
const getAnimatedStyle = getStyle as unknown as (el: unknown) => Record<string, unknown>;

const TODAY = '2026-12-03';
const steps = (date: string, value: number): Measurement => ({ id: 0, type: 'steps', date, value, created_at: '' });

async function setup(entries: Measurement[], target = 10000) {
  const onEditTarget = jest.fn();
  await render(
    <GestureHandlerRootView>
      <StepsCard
        today={TODAY}
        entries={entries}
        target={target}
        stats={stepsStats(entries, TODAY, target)}
        onEditTarget={onEditTarget}
      />
    </GestureHandlerRootView>,
  );
  return { onEditTarget };
}

const hidden = { includeHiddenElements: true };
// Jest renders the light theme: positive #047857, text #0D1113.
const POSITIVE = 'rgba(4, 120, 87, 1)';
const TEXT = 'rgba(13, 17, 19, 1)';

// This week: 12,000 + 6,000 + 9,000 → 9,000 avg, 1 day hit. Last week: 8,180 → +820.
const week = [
  steps('2026-11-24', 8180),
  steps('2026-11-28', 12000),
  steps('2026-12-01', 6000),
  steps(TODAY, 9000),
];

describe('StepsCard', () => {
  test('stat texts and labels', async () => {
    await setup(week);
    expect(screen.getByLabelText('7-day average, 9,000 steps.')).toBeTruthy();
    expect(screen.getByLabelText('Goal hit, 1 of the last 7 days.')).toBeTruthy();
    expect(screen.getByLabelText('Change versus last week, plus 820 steps a day.')).toBeTruthy();
    expect(screen.getByText('of 7', hidden)).toBeTruthy();
    expect(screen.getByText('last 7 days', hidden)).toBeTruthy();
    expect(screen.getByText('steps a day', hidden)).toBeTruthy();
    expect(screen.getByText('+820', hidden)).toBeTruthy();
  });

  test('average at or above target is positive', async () => {
    await setup(week, 9000);
    expect(screen.getByLabelText('7-day average, 9,000 steps, at or above your target.')).toBeTruthy();
    expect(getAnimatedStyle(screen.getByText('9,000', hidden))).toMatchObject({ color: POSITIVE });
  });

  test('average below target is plain text; Goal hit is never coloured', async () => {
    await setup(week);
    expect(getAnimatedStyle(screen.getByText('9,000', hidden))).toMatchObject({ color: TEXT });
    expect(getAnimatedStyle(screen.getByText('1', hidden))).toMatchObject({ color: TEXT });
  });

  test('empty windows', async () => {
    await setup([steps('2026-11-01', 5000)]);
    expect(screen.getByLabelText('7-day average, not enough data yet.')).toBeTruthy();
    expect(screen.getByText("Needs this week's data", hidden)).toBeTruthy();
    expect(screen.getByLabelText('Change versus last week, not enough data yet.')).toBeTruthy();
    expect(screen.queryByText("Needs last week's data", hidden)).toBeNull();
    expect(screen.getByLabelText('Goal hit, 0 of the last 7 days.')).toBeTruthy();
  });

  test('no last week', async () => {
    await setup([steps(TODAY, 5000)]);
    expect(screen.getByText("Needs last week's data", hidden)).toBeTruthy();
  });

  test('no change reads 0', async () => {
    await setup([steps('2026-11-25', 7000), steps(TODAY, 7000)]);
    expect(screen.getByLabelText('Change versus last week, no change.')).toBeTruthy();
  });

  test('target meta opens the target sheet', async () => {
    const { onEditTarget } = await setup(week, 12000);
    expect(screen.getByText('Target: 12,000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Daily steps target: 12,000 steps. Edit target.' }));
    expect(onEditTarget).toHaveBeenCalled();
  });

  test('range tabs default to 1M and the chart summary follows them', async () => {
    await setup(week);
    expect(screen.getByRole('tab', { name: '1 month', selected: true })).toBeTruthy();
    expect(screen.getByRole('adjustable').props.accessibilityLabel).toBe(
      'Steps, last month. Average 8,795 steps a day. Goal hit on 1 of 30 days. Target 10,000 steps.',
    );
    await fireEvent.press(screen.getByRole('tab', { name: '1 week' }));
    expect(screen.getByRole('adjustable').props.accessibilityLabel).toBe(
      'Steps, last week. Average 9,000 steps a day. Goal hit on 1 of 7 days. Target 10,000 steps.',
    );
  });

  test('resting readout and chart value', async () => {
    await setup(week);
    expect(screen.getByText(/^Today/)).toBeTruthy();
    expect(screen.getByRole('adjustable').props.accessibilityValue.text).toBe('Today, 9,000 steps, average 9,000');
  });

  test('a week bar just under target never reads 0 below target', async () => {
    // Week of Mon 23 Nov: mean 9,999.6 (hit false). Latest bar: this week.
    const near = [10000, 10000, 10000, 10000, 9998].map((v, i) => steps(`2026-11-2${3 + i}`, v));
    await setup([...near, steps(TODAY, 5000)]);
    await fireEvent.press(screen.getByRole('tab', { name: '1 year' }));
    // TalkBack swipe down steps from the latest bar to the one before.
    await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(screen.getByText(/^Week of/)).toBeTruthy();
    expect(screen.getByText('1 below target')).toBeTruthy();
    expect(screen.getByRole('adjustable').props.accessibilityValue.text).toMatch(/^Week of .*, 10,000 steps a day, 1 below target$/);
  });
});
