import { render } from '@testing-library/react-native';

import { RoutineList } from '@/features/workouts/components/RoutineList';
import type { Routine, RoutineGroup } from '@/features/workouts/types';

const mockRemoveFrame = jest.fn();
const mockRecordFrame = jest.fn();
const mockCancel = jest.fn();
let mockActive: Routine | null = null;
const mockGroup: RoutineGroup = {
  id: null,
  name: 'My Routines',
  position: -1,
  expanded: true,
  routines: [],
};

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual('react-native').View,
}));
jest.mock('@/features/workouts/components/RoutineDragSurface', () => ({
  RoutineDragSurface: ({ children }: { children: import('react').ReactNode }) =>
    children,
}));
jest.mock('@/features/workouts/useRoutineDrag', () => ({
  useRoutineDrag: () => ({
    recordFrame: mockRecordFrame,
    removeFrame: mockRemoveFrame,
    cancel: mockCancel,
    list: { current: null },
    rows: [{ key: 'group:default', type: 'group', group: mockGroup }],
    active: mockActive,
    onScroll: jest.fn(),
    contentHeight: { set: jest.fn() },
  }),
}));

it('retains measured cell frames when drag changes animation settings, and removes them on unmount', async () => {
  const props = {
    groups: [mockGroup],
    organizing: false,
    disabled: false,
    header: null,
    onOpen: jest.fn(),
    onRoutineMenu: jest.fn(),
    onFolderMenu: jest.fn(),
    onToggle: jest.fn(),
    onMove: jest.fn(),
    onMoveFolder: jest.fn(),
  };
  const { rerender, unmount } = await render(<RoutineList {...props} />);
  mockActive = { id: 'pull', name: 'Pull', folderId: null, position: 0 };
  await rerender(<RoutineList {...props} />);
  expect(mockRemoveFrame).not.toHaveBeenCalled();
  mockActive = null;
  await rerender(<RoutineList {...props} />);
  expect(mockRemoveFrame).not.toHaveBeenCalled();
  await unmount();
  expect(mockRemoveFrame).toHaveBeenCalledWith('group:default');
});
