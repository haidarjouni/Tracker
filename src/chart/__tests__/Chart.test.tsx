import { describe, expect, jest, test } from '@jest/globals';
import { Circle, Points, Skia } from '@shopify/react-native-skia';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import type { SharedValue } from 'react-native-reanimated';
import { colors } from '@/theme/tokens';
import { Chart } from '../Chart';
import { dayIndex } from '../days';
import { rangeWindow, toMatrix, yScale } from '../scales';
import type { ChartMode, Point, Range, Selection } from '../types';

const TODAY = '2026-12-01';
const pt = (date: string, value: number): Point => ({ date, day: dayIndex(date), value });

const values = [pt('2026-11-25', 83), pt('2026-11-27', 82.6), pt('2026-11-30', 82.4)];
const line = [pt('2026-11-25', 83), pt('2026-11-27', 82.8), pt('2026-11-30', 82.6)];

async function setup(mode: ChartMode, data: Point[], extra: { a11yValue?: (s: Selection | null) => string; goal?: number; range?: Range; line?: Point[] } = {},
) {
  const renderReadout = jest.fn((sel: Selection | null) => (
    <Text>{sel ? `Scrub ${sel.date} ${sel.value}` : 'Resting'}</Text>
  ));
  const a11yValue = jest.fn(extra.a11yValue ?? ((sel: Selection | null) => (sel ? `Value ${sel.date}` : 'Latest')));
  const result = await render(
    <GestureHandlerRootView>
      <Chart
        mode={mode}
        range={extra.range ?? '1M'}
        today={TODAY}
        values={data}
        line={mode === 'points' ? undefined : (extra.line ?? (data.length ? line.slice(0, data.length) : []))}
        goal={extra.goal ?? null}
        formatTick={(v) => String(v)}
        renderReadout={renderReadout}
        a11yLabel="Weight, last month."
        a11yValue={a11yValue}
        emptyText="Your trend line starts with your first entry."
        emptyRangeText="No weight entries in the last month"
        onePointText="Log a few more days to see your trend."
      />
    </GestureHandlerRootView>,
  );
  return { renderReadout, a11yValue, result };
}

async function layout() {
  await fireEvent(screen.getByRole('adjustable'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 236 } },
  });
}

const modes: ChartMode[] = ['line', 'points', 'bars'];

describe.each(modes)('Chart %s mode', (mode) => {
  test('empty state shows the empty text and no readout', async () => {
    const { renderReadout } = await setup(mode, []);
    await layout();
    expect(screen.getByText('Your trend line starts with your first entry.')).toBeTruthy();
    expect(renderReadout).not.toHaveBeenCalled();
  });

  test('one point shows the one-point text', async () => {
    await setup(mode, [pt('2026-11-30', 82.4)]);
    await layout();
    expect(screen.getByText('Log a few more days to see your trend.')).toBeTruthy();
  });

  test('no entries in the window shows the empty-range text', async () => {
    await setup(mode, [pt('2025-01-01', 90), pt('2025-01-03', 89)]);
    await layout();
    expect(screen.getByText('No weight entries in the last month')).toBeTruthy();
  });

  test('data at rest renders the resting readout', async () => {
    const { renderReadout } = await setup(mode, values);
    await layout();
    expect(screen.getByText('Resting')).toBeTruthy();
    expect(renderReadout).toHaveBeenLastCalledWith(null);
    expect(screen.queryByText('Your trend line starts with your first entry.')).toBeNull();
  });
});

describe('Chart accessibility', () => {
  test('one adjustable element with the label and value passed in', async () => {
    await setup('line', values);
    await layout();
    const chart = screen.getByRole('adjustable');
    expect(chart.props.accessibilityLabel).toBe('Weight, last month.');
    expect(chart.props.accessibilityValue).toEqual({ text: 'Latest' });
  });

  test('decrement then increment step through the marks', async () => {
    const { a11yValue } = await setup('line', values);
    await layout();
    const chart = screen.getByRole('adjustable');

    // From rest, the latest mark counts as the current one, so decrement goes to the one before it.
    await fireEvent(chart, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(a11yValue).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2026-11-27', value: 82.6, line: 82.8, span: 1 }),
    );
    expect(screen.getByText('Scrub 2026-11-27 82.6')).toBeTruthy();
    expect(screen.getByRole('adjustable').props.accessibilityValue).toEqual({ text: 'Value 2026-11-27' });

    await fireEvent(chart, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(a11yValue).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2026-11-30', value: 82.4, line: 82.6 }),
    );
  });

  test('bars mode selections carry span and hit', async () => {
    const { a11yValue } = await setup('bars', values);
    await layout();
    await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(a11yValue).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2026-11-27', span: 1, hit: expect.any(Boolean) }),
    );
  });
});

describe('Chart marks', () => {
  test('bars: one hit and one quiet bar, each a vertical pair from the same baseline', async () => {
    jest.mocked(Points).mockClear();
    const steps = [pt('2026-11-29', 12000), pt('2026-11-30', 4000)];
    await setup('bars', steps, { goal: 10000 });
    await layout();
    const lines = jest.mocked(Points).mock.calls.map(([p]) => p).filter((p) => p.mode === 'lines');
    const byColor = (name: 'positive' | 'data-quiet') =>
      (lines.findLast((p) => p.color === colors.dark[name] || p.color === colors.light[name])!.points as SharedValue<
        { x: number; y: number }[]
      >).get();
    const hit = byColor('positive');
    const quiet = byColor('data-quiet');
    expect(hit).toHaveLength(2);
    expect(quiet).toHaveLength(2);
    // Vertical strokes, the hit bar (29 Nov) left of the quiet one (30 Nov), sharing a bottom end.
    expect(hit[0].x).toBe(hit[1].x);
    expect(quiet[0].x).toBe(quiet[1].x);
    expect(hit[0].x).toBeLessThan(quiet[0].x);
    expect(hit[0].y).toBeCloseTo(quiet[0].y);
    // 12,000 steps reach higher (smaller y) than 4,000.
    expect(hit[1].y).toBeLessThan(quiet[1].y);
  });
});

describe('Chart scrub', () => {
  test('a pan to a mark selects it and renders its readout', async () => {
    const { renderReadout } = await setup('line', values);
    await layout();
    const m = toMatrix(rangeWindow('1M', TODAY, values[0].date), yScale([82, 83], null), { width: 320, height: 184, inset: 8 });
    const x = m.sx * dayIndex('2026-11-27') + m.tx;
    const pan = createGestureController('chart-scrub-pan');
    await act(async () => {
      pan.begin({ x });
      pan.activate({ x });
      pan.update({ x: x + 2 });
    });
    expect(renderReadout).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2026-11-27', value: 82.6, line: 82.8, span: 1 }),
    );
    expect(screen.getByText('Scrub 2026-11-27 82.6')).toBeTruthy();
  });
});

// A daily series from `from` to TODAY.
function daily(from: string, value = 80): Point[] {
  const out: Point[] = [];
  for (let d = dayIndex(from); d <= dayIndex(TODAY); d++) out.push({ date: new Date(d * 86_400_000).toISOString().slice(0, 10), day: d, value });
  return out;
}

describe('Chart edges', () => {
  test.each<Range>(['3M', '1Y', 'All'])('%s: the now-dot on today stays inside a 320 dp plot', async (range) => {
    jest.mocked(Circle).mockClear();
    const series = daily('2023-01-01');
    await setup('line', series, { range, line: series });
    await layout();
    const nowDots = jest
      .mocked(Circle)
      .mock.calls.map(([p]) => p)
      .filter((p) => p.color === colors.dark['now-dot'] || p.color === colors.light['now-dot']);
    const cx = (nowDots.at(-1) as unknown as { cx: SharedValue<number> }).cx.get();
    expect(cx + 7).toBeLessThanOrEqual(320);
  });
});

describe('Chart zoom path', () => {
  test('after the zoom settles, the line path holds only the new window', async () => {
    jest.useFakeTimers();
    try {
      const svg = jest.mocked(Skia.Path.MakeFromSVGString);
      const series = daily('2025-12-01'); // a year of daily points
      const points = (s: string) => (s.match(/[MC]/g) ?? []).length; // one command per point
      const props = (range: Range) => ({ range, line: series });
      const { result } = await setup('line', series, props('All'));
      await layout();
      const rerender = (range: Range) =>
        result.rerender(
          <GestureHandlerRootView>
            <Chart
              mode="line"
              range={range}
              today={TODAY}
              values={series}
              line={series}
              goal={null}
              formatTick={String}
              renderReadout={() => null}
              a11yLabel="Weight"
              a11yValue={() => ''}
              emptyText="e"
              emptyRangeText="r"
              onePointText="o"
            />
          </GestureHandlerRootView>,
        );
      svg.mockClear();
      await rerender('1M');
      // During the zoom the path still spans the old (All) window.
      expect(points(svg.mock.calls.at(-1)![0])).toBeGreaterThan(300);
      await act(async () => {
        jest.advanceTimersByTime(2000);
      });
      // 30 days plus one neighbour before the window.
      expect(points(svg.mock.calls.at(-1)![0])).toBeLessThanOrEqual(32);
    } finally {
      jest.useRealTimers();
    }
  });
});
