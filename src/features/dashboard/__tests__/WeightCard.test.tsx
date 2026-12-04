import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { chartYScale } from '@/chart/scales';
import { addDays } from '@/lib/dates';
import type { Goal } from '@/lib/goal';
import { weightStats, type Entry } from '@/lib/stats';
import { formatValue, type Units } from '@/lib/units';
import { WeightCard, tickDecimals } from '../WeightCard';

// The real chart behind a spy that records its latest props and counts mounts.
const mockChart: { props: Record<string, any>; mounts: number } = { props: {}, mounts: 0 };
jest.mock('@/chart/Chart', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  const actual = jest.requireActual<typeof import('@/chart/Chart')>('@/chart/Chart');
  return {
    Chart: (props: Record<string, unknown>) => {
      mockChart.props = props;
      useEffect(() => {
        mockChart.mounts++;
      }, []);
      return actual.Chart(props as never);
    },
  };
});
const chartProps = () => mockChart.props;

const TODAY = '2026-12-04';
const goal: Goal = { direction: 'lose', targetKg: 78 };
const e = (date: string, value: number): Entry => ({ date, value });
const recent = [e('2026-11-30', 82), e('2026-12-02', 83), e(TODAY, 82.4)];

const ui = (entries: Entry[], units: Units, g: Goal | null, today = TODAY) => (
  <GestureHandlerRootView>
    <WeightCard
      stats={weightStats(entries, today, g, units)}
      entries={entries}
      today={today}
      goal={g}
      units={units}
      onEditGoal={jest.fn()}
      onSetGoal={jest.fn()}
    />
  </GestureHandlerRootView>
);

async function setup(entries: Entry[], units: Units = 'metric', g: Goal | null = goal) {
  mockChart.mounts = 0;
  const view = await render(ui(entries, units, g));
  return { rerender: (u: Units, today = TODAY) => view.rerender(ui(entries, u, g, today)) };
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
    expect(chartProps().values).toHaveLength(1826);
    expect(chartProps().line.length).toBeGreaterThan(0);
  });

  test('flat week: ticks are distinct and the scale has a span', async () => {
    const flat = Array.from({ length: 7 }, (_, i) => e(addDays(TODAY, i - 6), 82.4));
    await setup(flat, 'metric', null);
    const { values, line, formatTick } = chartProps();
    const y = chartYScale('line', values.map((p: { value: number }) => p.value), line.map((p: { value: number }) => p.value), null, true);
    expect(y.max - y.min).toBeGreaterThanOrEqual(1);
    expect(new Set(y.ticks.map(formatTick)).size).toBeGreaterThan(1);
  });

  test('tick precision comes from the visible range', async () => {
    await setup([e('2026-06-01', 70), e('2026-11-30', 82), e('2026-12-02', 82.5), e(TODAY, 83)], 'metric', null);
    await fireEvent.press(screen.getByRole('tab', { name: '1 week' }));
    await waitFor(() => expect(chartProps().range).toBe('1W'));
    expect(chartProps().formatTick(82.5)).toBe('82.5');
  });

  test('wide imperial All range prints whole ticks', async () => {
    const year = Array.from({ length: 12 }, (_, i) => e(`2026-${String(i + 1).padStart(2, '0')}-01`, 100 - i * 2.5));
    await setup(year, 'imperial', null);
    await fireEvent.press(screen.getByRole('tab', { name: 'All time' }));
    await waitFor(() => expect(chartProps().range).toBe('All'));
    expect(chartProps().formatTick(180)).toBe('180');
  });

  test('dots are rounded as shown, the trend is converted but not rounded', async () => {
    await setup(recent, 'imperial');
    const { values, line } = chartProps();
    recent.forEach((r, i) => expect(values[i].value).toBe(Number(formatValue('weight', r.value, 'imperial'))));
    const trendKg = (82 + 83 + 82.4) / 3;
    const expected = trendKg / 0.45359237;
    expect(line.at(-1).value).toBeCloseTo(expected, 6);
    expect(line.at(-1).value).not.toBe(Math.round(expected * 10) / 10);
  });

  test('summary difference is the difference of the spoken numbers', async () => {
    await setup([e('2026-11-10', 82.04), e(TODAY, 82.46)], 'metric', null);
    expect(label()).toBe('Weight, last month. Trend from 82.0 to 82.5 kilograms, up 0.5.');
  });

  test('midnight and unit changes remount the chart, a range change does not', async () => {
    const { rerender } = await setup(recent);
    expect(mockChart.mounts).toBe(1);
    await fireEvent.press(screen.getByRole('tab', { name: '3 months' }));
    await waitFor(() => expect(chartProps().range).toBe('3M'));
    expect(mockChart.mounts).toBe(1);
    await rerender('metric', '2026-12-05');
    expect(mockChart.mounts).toBe(2);
    expect(screen.getByText(/^Yesterday/)).toBeTruthy();
    await rerender('imperial', '2026-12-05');
    expect(mockChart.mounts).toBe(3);
  });
});
