import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { MeasurementChart } from '@/features/home/components/MeasurementChart';
import { chartGeometry } from '@/features/home/chartGeometry';
import {
  chartWindow,
  measurementPoints,
  yAxisBounds,
} from '@/features/home/model';

const window = chartWindow('2026-11-08', 7);
const records = [
  { date: '2026-11-02', weightKg: 80, waistCm: null, steps: null },
  { date: '2026-11-03', weightKg: 79.8, waistCm: null, steps: null },
  { date: '2026-11-06', weightKg: 79.6, waistCm: null, steps: null },
];

let dimensions: jest.SpyInstance;
beforeEach(() => {
  jest.useFakeTimers();
  dimensions = jest
    .spyOn(
      jest.requireActual<typeof import('react-native')>('react-native'),
      'useWindowDimensions',
    )
    .mockReturnValue({
      width: 340,
      height: 640,
      scale: 1,
      fontScale: 1,
    });
});
afterEach(async () => {
  await act(() => jest.runAllTimers());
  dimensions.mockRestore();
  jest.useRealTimers();
});

const circles = () =>
  screen.container.queryAll((node) => node.type.endsWith('Circle'));
const paths = () =>
  screen.container.queryAll((node) => node.type.endsWith('Path'));

it.each([1, 2, 3])(
  'renders SVG points at the hit-test positions with font scale %i',
  async (fontScale) => {
    dimensions.mockReturnValue({
      width: 340,
      height: 640,
      scale: 1,
      fontScale,
    });
    const points = measurementPoints(records, 'weight', 'metric', window);
    await render(
      <MeasurementChart
        points={points}
        window={window}
        selectedIndex={2}
        onSelect={jest.fn()}
        label="Weight"
      />,
    );
    await fireEvent.layout(screen.getByTestId('weight-chart-layout'), {
      width: 340,
      height: 160,
      x: 0,
      y: 0,
    });
    const expected = chartGeometry(points, window, 340 - 40 * fontScale);
    const renderedCircles = circles();
    expect(renderedCircles.map((circle) => Number(circle.props.cx))).toEqual(
      expected.x,
    );
    expect(renderedCircles.map((circle) => Number(circle.props.r))).toEqual([
      2, 2, 5,
    ]);
    expect(
      renderedCircles[1].props.cx - renderedCircles[0].props.cx,
    ).toBeCloseTo(
      (renderedCircles[2].props.cx - renderedCircles[1].props.cx) / 3,
    );
    const line = paths().find((path) => path.props.strokeWidth === 2);
    expect(line).toBeTruthy();
    expect(line?.props.d).not.toMatch(/[CQ]/);
    expect(points.map((point) => point.value)).toEqual([80, 79.8, 79.6]);
    const bounds = yAxisBounds(points);
    const plotHeight = Math.max(140, fontScale * 56);
    renderedCircles.forEach((circle, index) => {
      expect(Number(circle.props.cy)).toBeCloseTo(
        plotHeight +
          10 -
          ((points[index].value - bounds.min) * plotHeight) /
            (bounds.max - bounds.min),
      );
    });
    const fillPath = paths()
      .map((path) => path.props.d as string)
      .sort((a, b) => b.length - a.length)[0];
    const coordinates = fillPath
      .match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!
      .map(Number);
    expect(coordinates.slice(-4)).toEqual([
      expected.x[expected.x.length - 1],
      plotHeight + 10,
      expected.initialSpacing,
      plotHeight + 10,
    ]);
  },
);

it('renders a single actual point without an area or line segment', async () => {
  const points = measurementPoints([records[1]], 'weight', 'metric', window);
  await render(
    <MeasurementChart
      points={points}
      window={window}
      selectedIndex={0}
      onSelect={jest.fn()}
      label="Weight"
    />,
  );
  await fireEvent.layout(screen.getByTestId('weight-chart-layout'), {
    width: 340,
    height: 160,
    x: 0,
    y: 0,
  });
  const renderedCircles = circles();
  expect(renderedCircles).toHaveLength(1);
  expect(Number(renderedCircles[0].props.r)).toBe(5);
  for (const path of paths()) {
    expect(path.props.d ?? '').not.toMatch(/[LCQ]/);
  }
});
