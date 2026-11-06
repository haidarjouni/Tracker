import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  PanResponder,
  type GestureResponderEvent,
  type PanResponderCallbacks,
  type PanResponderGestureState,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { MeasurementChart } from '@/features/home/components/MeasurementChart';
import { chartWindow, measurementPoints } from '@/features/home/model';

jest.mock('react-native-gifted-charts', () => ({
  LineChart: jest.fn(() => null),
}));

const window = chartWindow('2026-11-08', 7);
const points = measurementPoints(
  [
    { date: '2026-11-02', weightKg: 80, waistCm: null, steps: null },
    { date: '2026-11-03', weightKg: 79.8, waistCm: null, steps: null },
    { date: '2026-11-06', weightKg: 79.6, waistCm: null, steps: null },
  ],
  'weight',
  'metric',
  window,
);

function event(x: number, y = 30) {
  return {
    nativeEvent: { locationX: x, locationY: y },
  } as GestureResponderEvent;
}

let handlers: PanResponderCallbacks;
let responder: jest.SpyInstance;

beforeEach(() => {
  const create = PanResponder.create;
  responder = jest
    .spyOn(PanResponder, 'create')
    .mockImplementation((config) => {
      handlers = config;
      return create(config);
    });
});
afterEach(() => {
  responder.mockRestore();
  jest.clearAllMocks();
});

it('selects the nearest logged point on tap and leaves vertical movement to the page', async () => {
  const onSelect = jest.fn();
  await render(
    <MeasurementChart
      points={points}
      window={window}
      selectedIndex={2}
      onSelect={onSelect}
      label="Weight"
    />,
  );
  await fireEvent(screen.getByTestId('weight-chart-layout'), 'layout', {
    nativeEvent: { layout: { width: 340 } },
  });
  const touch = screen.getByTestId('weight-chart-touch');
  await act(() => touch.props.onTouchStart(event(50)));
  await act(() => touch.props.onTouchEnd(event(50)));
  expect(onSelect).toHaveBeenLastCalledWith(1);
  const gesture = (dx: number, dy: number) =>
    ({ dx, dy }) as PanResponderGestureState;
  expect(
    handlers.onStartShouldSetPanResponder?.(event(50), gesture(0, 0)),
  ).toBe(false);
  expect(
    handlers.onMoveShouldSetPanResponder?.(event(50), gesture(2, 30)),
  ).toBe(false);
  expect(
    handlers.onMoveShouldSetPanResponder?.(event(50), gesture(30, 2)),
  ).toBe(true);
  onSelect.mockClear();
  await act(() => touch.props.onTouchStart(event(50)));
  await act(() => touch.props.onTouchEnd(event(50, 100)));
  expect(onSelect).not.toHaveBeenCalled();
});

it('retains drag selection after release and keeps its responder across readout renders', async () => {
  const onSelect = jest.fn();
  const view = await render(
    <MeasurementChart
      points={points}
      window={window}
      selectedIndex={2}
      onSelect={onSelect}
      label="Weight"
    />,
  );
  await fireEvent(screen.getByTestId('weight-chart-layout'), 'layout', {
    nativeEvent: { layout: { width: 340 } },
  });
  const gesture = {} as PanResponderGestureState;
  await act(() => handlers.onPanResponderGrant?.(event(0), gesture));
  await view.rerender(
    <MeasurementChart
      points={points}
      window={window}
      selectedIndex={0}
      onSelect={onSelect}
      label="Weight"
    />,
  );
  await act(() => handlers.onPanResponderMove?.(event(100), gesture));
  await act(() => handlers.onPanResponderRelease?.(event(100), gesture));
  expect(onSelect).toHaveBeenLastCalledWith(1);
  expect(responder).toHaveBeenCalledTimes(1);
  const props = jest.mocked(LineChart).mock.lastCall?.[0];
  expect(props?.data?.[0].dataPointRadius).toBe(5);
  expect(props?.data).toHaveLength(3);
  expect(props?.curved).toBe(false);
  expect(props?.height).toBe(140);
});
