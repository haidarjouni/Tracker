import { act, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { RoutineDragSurface } from '@/features/workouts/components/RoutineDragSurface';
import { routineRows } from '@/features/workouts/dragGeometry';
import type { useRoutineDrag } from '@/features/workouts/useRoutineDrag';

type Pointer = { absoluteX: number; absoluteY: number };
type Handlers = {
  enabledValue: boolean;
  start?: (event: Pointer) => void;
  update?: (event: Pointer) => void;
  finalize?: (event: Pointer, success: boolean) => void;
};
const mockGestures: Handlers[] = [];

jest.mock('@/components/ui/Motion', () => ({
  MotionView:
    jest.requireActual<typeof import('react-native')>('react-native').View,
}));

jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: import('react').ReactNode }) =>
    children,
  Gesture: {
    Pan: () => {
      const handlers: Handlers = { enabledValue: true };
      mockGestures.push(handlers);
      const gesture = {
        enabled(value: boolean) {
          handlers.enabledValue = value;
          return gesture;
        },
        activateAfterLongPress() {
          return gesture;
        },
        onStart(callback: Handlers['start']) {
          handlers.start = callback;
          return gesture;
        },
        onUpdate(callback: Handlers['update']) {
          handlers.update = callback;
          return gesture;
        },
        onFinalize(callback: Handlers['finalize']) {
          handlers.finalize = callback;
          return gesture;
        },
      };
      return gesture;
    },
  },
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    View: jest.requireActual<typeof import('react-native')>('react-native')
      .View,
  },
  useAnimatedStyle: (callback: () => unknown) => callback(),
}));
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (callback: (...args: unknown[]) => void, ...args: unknown[]) =>
    callback(...args),
}));
jest.mock('@/theme/AppThemeProvider', () => ({
  useAppTheme: () => ({
    colors: jest.requireActual('@/theme/tokens.json').light,
  }),
}));

function shared<T>(value: T) {
  return {
    value,
    set(next: T) {
      this.value = next;
    },
  };
}

function dragState() {
  const routine = { id: 'pull', name: 'Pull', folderId: null, position: 0 };
  return {
    active: null,
    rows: routineRows([
      {
        id: null,
        name: 'My Routines',
        position: -1,
        expanded: true,
        routines: [routine],
      },
      { id: 'ppl', name: 'PPL', position: 0, expanded: true, routines: [] },
    ]),
    source: shared(''),
    pointer: shared({ x: 0, y: 0 }),
    grabOffset: shared(0),
    frames: shared([
      { key: 'routine:pull', y: 100, height: 100 },
      { key: 'group:ppl', y: 600, height: 50 },
    ]),
    candidates: shared([{ key: 'routine:pull', routine }]),
    bounds: shared({ x: 0, y: 0, width: 400, height: 700 }),
    offset: shared(0),
    begin: jest.fn(),
    finish: jest.fn(),
    viewport: { current: null },
    measureViewport: jest.fn(),
  };
}

beforeEach(() => {
  mockGestures.length = 0;
});

it('keeps one gesture owner alive after virtualization removes the source child', async () => {
  const state = dragState();
  const drag = state as unknown as ReturnType<typeof useRoutineDrag>;
  const { rerender } = await render(
    <RoutineDragSurface drag={drag} enabled>
      <Text>Source card</Text>
    </RoutineDragSurface>,
  );
  const handlers = mockGestures[0];
  await act(() => handlers.start!({ absoluteX: 100, absoluteY: 150 }));
  expect(state.source.value).toBe('pull');
  expect(state.begin).toHaveBeenCalledTimes(1);
  state.frames.set([{ key: 'group:ppl', y: 600, height: 50 }]);
  await rerender(
    <RoutineDragSurface drag={drag} enabled>
      <Text>Destination card</Text>
    </RoutineDragSurface>,
  );
  expect(mockGestures).toHaveLength(1);
  await act(() => handlers.update!({ absoluteX: 100, absoluteY: 640 }));
  await act(() => handlers.finalize!({ absoluteX: 100, absoluteY: 640 }, true));
  expect(state.finish).toHaveBeenCalledWith(true, 'group:ppl', true);
  expect(state.source.value).toBe('');
});

it('does not begin dragging from a header or the gap outside a card frame', async () => {
  const state = dragState();
  await render(
    <RoutineDragSurface
      drag={state as unknown as ReturnType<typeof useRoutineDrag>}
      enabled
    >
      <Text>List</Text>
    </RoutineDragSurface>,
  );
  await act(() => mockGestures[0].start!({ absoluteX: 100, absoluteY: 20 }));
  await act(() => mockGestures[0].start!({ absoluteX: 100, absoluteY: 620 }));
  expect(state.begin).not.toHaveBeenCalled();
  expect(state.source.value).toBe('');
});

it('cancels a drop outside the viewport and disables gestures in Organize mode', async () => {
  const state = dragState();
  const drag = state as unknown as ReturnType<typeof useRoutineDrag>;
  const { rerender } = await render(
    <RoutineDragSurface drag={drag} enabled>
      <Text>List</Text>
    </RoutineDragSurface>,
  );
  await act(() => mockGestures[0].start!({ absoluteX: 100, absoluteY: 150 }));
  await act(() => mockGestures[0].update!({ absoluteX: 500, absoluteY: 640 }));
  await act(() =>
    mockGestures[0].finalize!({ absoluteX: 500, absoluteY: 640 }, true),
  );
  expect(state.finish).toHaveBeenCalledWith(false, 'group:ppl', true);
  await rerender(
    <RoutineDragSurface drag={drag} enabled={false}>
      <Text>Organize</Text>
    </RoutineDragSurface>,
  );
  expect(mockGestures[mockGestures.length - 1].enabledValue).toBe(false);
});
