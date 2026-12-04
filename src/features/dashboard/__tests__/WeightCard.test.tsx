import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Chart } from '@/chart/Chart';
import type { Goal } from '@/lib/goal';
import { weightStats, type Entry } from '@/lib/stats';
import type { Units } from '@/lib/units';
import { WeightCard, tickDecimals } from '../WeightCard';

// The real chart, wrapped so a test can read the props the card passes.
jest.mock('@/chart/Chart', () => {
  const actual = jest.requireActual<typeof import('@/chart/Chart')>('@/chart/Chart');
  return { Chart: jest.fn(actual.Chart) };
});
const chartProps = () => (Chart as unknown as jest.Mock).mock.calls.at(-1)![0] as Record<string, unknown>;

const TODAY = '2026-12-04';
const goal: Goal = { direction: 'lose', targetKg: 78 };
const e = (date: string, value: number): Entry => ({ date, value });
const recent = [e('2026-11-30', 82), e('2026-12-02', 83), e(TODAY, 82.4)];

async function setup(entries: Entry[], units: Units = 'metric', g: Goal | null = goal) {
  await render(
    <GestureHandlerRootView>
      <WeightCard
        stats={weightStats(entries, TODAY, g, units)}
        entries={entries}
        today={TODAY}
        goal={g}
        units={units}
        onEditGoal={jest.fn()}
        onSetGoal={jest.fn()}
      />
    </GestureHandlerRootView>,
  );
}
const label = () => screen.getByRole('adjustable').props.accessibilityLabel as string;

describe('WeightCard chart', () => {
  test('five range tabs, 1M selected', async () => {
    await setup(recent);
    expect(screen.getByLabelText('Weight chart range')).toBeTruthy();
    for (const name of ['1 week', '1 month', '3 months', '1 year', 'All time']) expect(screen.getByRole('tab', { name })).toBeTruthy();
    expect(screen.getByRole('tab', { name: '1 month', selected: true })).toBeTruthy();
    expect(chartProps()).toMatchObject({ mode: 'line', range: '1M', goal: 78, goalLabel: 'Goal 78.0 kg' });
  });

  test('resting readout: today, yesterday, older', async () => {
    await setup(recent);
    expect(screen.getByText('Today · 82.4 kg · trend 82.5')).toBeTruthy();
    expect(screen.getByRole('adjustable').props.accessibilityValue.text).toBe('Today, 82.4 kilograms, trend 82.5');
  });

  test('latest yesterday', async () => {
    await setup([e('2026-12-01', 82), e('2026-12-03', 83)]);
    expect(screen.getByText(/^Yesterday · 83\.0 kg · trend 82\.5$/)).toBeTruthy();
    expect(screen.getByRole('adjustable').props.accessibilityValue.text).toBe('Yesterday, 83.0 kilograms, trend 82.5');
  });

  test('latest older', async () => {
    await setup([e('2026-11-25', 82), e('2026-11-28', 83)]);
    expect(screen.getByText(/^Latest .+ · 83\.0 kg · trend 82\.5$/)).toBeTruthy();
    expect(screen.getByRole('adjustable').props.accessibilityValue.text).toMatch(/^Latest, .+, 83\.0 kilograms, trend 82\.5$/);
  });

  test('imperial', async () => {
    await setup(recent, 'imperial');
    expect(chartProps()).toMatchObject({ goal: 172, goalLabel: 'Goal 172.0 lb' });
    expect(screen.getByText(/^Today · 181\.7 lb · trend \d+\.\d$/)).toBeTruthy();
    expect(label()).toMatch(/pounds, (down|up) .+ Goal 172\.0 pounds\.$/);
  });

  test('one entry in total has no trend', async () => {
    await setup([e(TODAY, 82.4)]);
    expect(label()).toBe('Weight, last month. One entry, 82.4 kilograms. Goal 78.0 kilograms.');
    expect(screen.getByRole('adjustable').props.accessibilityValue.text).toBe('Today, 82.4 kilograms');
  });

  test('empty range on 1W says so and has no goal sentence', async () => {
    await setup([e('2026-11-01', 82), e('2026-11-10', 83)]);
    await fireEvent.press(screen.getByRole('tab', { name: '1 week' }));
    await waitFor(() => expect(label()).toBe('Weight, last week. No entries in this range.'));
    expect(chartProps().emptyRangeText).toBe('No weight entries in the last week');
  });

  test('summary: trend from, to and the difference of the spoken numbers', async () => {
    await setup(recent);
    expect(label()).toBe('Weight, last month. Trend from 82.0 to 82.5 kilograms, up 0.5. Goal 78.0 kilograms.');
  });

  test('no goal: no goal sentence or label', async () => {
    await setup(recent, 'metric', null);
    expect(label()).not.toMatch(/Goal/);
    expect(chartProps()).toMatchObject({ goal: null, goalLabel: undefined });
  });

  test('tick precision follows the step', () => {
    expect(tickDecimals(2)).toBe(0);
    expect(tickDecimals(0.5)).toBe(1);
    expect(tickDecimals(0.05)).toBe(2);
    expect(tickDecimals(0.09999999999999432)).toBe(1);
  });

  test('near-flat imperial week prints one precision', async () => {
    await setup([e('2026-12-02', 82.4), e('2026-12-03', 82.4), e(TODAY, 82.4)], 'imperial', null);
    await fireEvent.press(screen.getByRole('tab', { name: '1 week' }));
    await waitFor(() => expect(chartProps().range).toBe('1W'));
    const fmt = chartProps().formatTick as (v: number) => string;
    const out = [182, 182.5, 183].map(fmt);
    expect(new Set(out.map((t) => t.split('.')[1]?.length ?? 0)).size).toBe(1);
  });

  test('five years of daily entries render and All does not throw', async () => {
    const start = Date.UTC(2021, 11, 4, 12);
    const many = Array.from({ length: 1826 }, (_, i) =>
      e(new Date(start + i * 86400000).toISOString().slice(0, 10), 82 + Math.sin(i / 20)),
    );
    await setup(many);
    await fireEvent.press(screen.getByRole('tab', { name: 'All time' }));
    await waitFor(() => expect(chartProps().range).toBe('All'));
  });
});
