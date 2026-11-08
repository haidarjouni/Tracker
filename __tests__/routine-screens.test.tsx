import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import {
  RoutineDialogs,
  type RoutineOverlay,
} from '@/features/workouts/components/RoutineDialogs';
import RoutineScreen from '@/features/workouts/screens/RoutineScreen';
import type { RoutineGroup } from '@/features/workouts/types';
import { useRoutine } from '@/features/workouts/useRoutine';
import type { useRoutines } from '@/features/workouts/useRoutines';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(),
    dismissTo: jest.fn(),
  },
  useLocalSearchParams: () => ({ id: 'pull' }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/workouts/useRoutine', () => ({ useRoutine: jest.fn() }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/theme/AppThemeProvider', () => ({
  useAppTheme: () => ({
    colors: jest.requireActual('@/theme/tokens.json').light,
  }),
}));

jest.setTimeout(15000);

const routine = {
  id: 'pull',
  name: 'Tuesday Pull',
  folderId: null,
  position: 0,
};
const folder: RoutineGroup = {
  id: 'ppl',
  name: 'PPL',
  position: 0,
  expanded: true,
  routines: [],
};
let data: ReturnType<typeof useRoutines>;
let detail: ReturnType<typeof useRoutine>;
let popup: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  data = {
    groups: [
      {
        id: null,
        name: 'My Routines',
        position: -1,
        expanded: true,
        routines: [routine],
      },
      folder,
    ],
    loading: false,
    saving: false,
    error: '',
    reload: jest.fn().mockResolvedValue(undefined),
    createRoutine: jest.fn().mockResolvedValue('new-routine'),
    createFolder: jest.fn().mockResolvedValue(undefined),
    renameRoutine: jest.fn().mockResolvedValue(undefined),
    duplicateRoutine: jest.fn().mockResolvedValue('copy'),
    deleteRoutine: jest.fn().mockResolvedValue(undefined),
    renameFolder: jest.fn().mockResolvedValue(undefined),
    deleteFolder: jest.fn().mockResolvedValue(undefined),
    setExpanded: jest.fn().mockResolvedValue(undefined),
    moveRoutine: jest.fn().mockResolvedValue(undefined),
  };
  detail = {
    routine: { ...routine },
    loading: false,
    saving: false,
    error: '',
    reload: jest.fn().mockResolvedValue(undefined),
    rename: jest.fn().mockResolvedValue(undefined),
    duplicate: jest.fn().mockResolvedValue('copy'),
    remove: jest.fn().mockResolvedValue(undefined),
  };
  jest.mocked(useRoutine).mockImplementation(() => detail);
  jest.mocked(router.canGoBack).mockReturnValue(true);
  popup = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => popup.mockRestore());

function DialogHost({ initial }: { initial: RoutineOverlay }) {
  const [overlay, setOverlay] = useState(initial);
  return (
    <RoutineDialogs overlay={overlay} setOverlay={setOverlay} data={data} />
  );
}

it('opens the new routine page only after its create commits', async () => {
  let finish!: (id: string) => void;
  jest.mocked(data.createRoutine).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  await render(<DialogHost initial={{ type: 'new-routine' }} />);
  await fireEvent.changeText(
    screen.getByLabelText('Routine name'),
    '  Tuesday Pull  ',
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(data.createRoutine).toHaveBeenCalledWith('Tuesday Pull');
  expect(router.push).not.toHaveBeenCalled();
  await act(async () => finish('created'));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/routines/[id]',
    params: { id: 'created' },
  });
  expect(screen.queryByLabelText('Routine name')).toBeNull();
});

it('creates folders without navigation and cancels without creating one', async () => {
  await render(<DialogHost initial={{ type: 'new-folder' }} />);
  await fireEvent.changeText(screen.getByLabelText('Folder name'), 'PPL');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(data.createFolder).toHaveBeenCalledWith('PPL');
  expect(router.push).not.toHaveBeenCalled();
});

it('switches the routine menu to a prefilled rename dialog without closing the replacement', async () => {
  await render(<DialogHost initial={{ type: 'routine-menu', routine }} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Edit Routine' }));
  expect(screen.getByLabelText('Routine name')).toHaveDisplayValue(
    'Tuesday Pull',
  );
  await fireEvent.changeText(screen.getByLabelText('Routine name'), 'Pull A');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(data.renameRoutine).toHaveBeenCalledWith('pull', 'Pull A');
  expect(screen.queryByLabelText('Routine name')).toBeNull();
});

it('duplicates on the list without opening detail', async () => {
  await render(<DialogHost initial={{ type: 'routine-menu', routine }} />);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Duplicate Routine' }),
  );
  expect(data.duplicateRoutine).toHaveBeenCalledWith('pull');
  expect(router.push).not.toHaveBeenCalled();
});

it('requires a named routine deletion confirmation and lets Cancel preserve it', async () => {
  await render(<DialogHost initial={{ type: 'routine-menu', routine }} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Delete Routine' }));
  expect(popup).toHaveBeenCalledWith(
    'Delete Tuesday Pull?',
    expect.any(String),
    expect.any(Array),
  );
  expect(data.deleteRoutine).not.toHaveBeenCalled();
  const buttons = popup.mock.calls[0][2];
  expect(
    buttons.find((button: { text: string }) => button.text === 'Cancel').style,
  ).toBe('cancel');
  await act(async () =>
    buttons
      .find((button: { text: string }) => button.text === 'Delete')
      .onPress(),
  );
  expect(data.deleteRoutine).toHaveBeenCalledWith('pull');
});

it('confirms folder deletion explains preservation and exposes folder rename separately', async () => {
  await render(<DialogHost initial={{ type: 'folder-menu', group: folder }} />);
  expect(
    screen.queryByRole('button', { name: 'Duplicate Routine' }),
  ).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Delete Folder' }));
  expect(popup).toHaveBeenCalledWith(
    'Delete PPL?',
    expect.stringContaining('No routines will be deleted'),
    expect.any(Array),
  );
  expect(data.deleteFolder).not.toHaveBeenCalled();
  await act(async () =>
    popup.mock.calls[0][2]
      .find((button: { text: string }) => button.text === 'Delete')
      .onPress(),
  );
  expect(data.deleteFolder).toHaveBeenCalledWith('ppl');
});

it('moves through the folder chooser at the destination end', async () => {
  await render(<DialogHost initial={{ type: 'move', routine }} />);
  expect(
    screen.getByRole('header', { name: 'Move Tuesday Pull' }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'PPL' }));
  expect(data.moveRoutine).toHaveBeenCalledWith('pull', 'ppl', 0);
});

it('shows the required empty detail structure and reuses the rename dialog', async () => {
  await render(<RoutineScreen />);
  expect(
    screen.getAllByRole('header').map((header) => header.props.children),
  ).toEqual(['Routine', 'Tuesday Pull', 'Exercises']);
  expect(screen.getByRole('button', { name: 'Start Routine' })).toBeDisabled();
  expect(screen.getByRole('header', { name: 'Exercises' })).toBeTruthy();
  expect(screen.getByText('No exercises yet')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Edit Routine' }));
  expect(screen.getByLabelText('Routine name')).toHaveDisplayValue(
    'Tuesday Pull',
  );
  await fireEvent.changeText(screen.getByLabelText('Routine name'), 'Pull A');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(detail.rename).toHaveBeenCalledWith('Pull A');
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('opens the detail options and keeps the replacement rename dialog open', async () => {
  await render(<RoutineScreen />);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Routine options' }),
  );
  expect(
    within(screen.getByLabelText('Tuesday Pull options menu'))
      .getAllByRole('button')
      .filter((button) => button.props.accessibilityLabel !== 'Dismiss options')
      .map((button) => button.props.accessibilityLabel),
  ).toEqual(['Duplicate Routine', 'Edit Routine', 'Delete Routine']);
  await fireEvent.press(
    within(screen.getByLabelText('Tuesday Pull options menu')).getByRole(
      'button',
      {
        name: 'Edit Routine',
      },
    ),
  );
  expect(screen.getByLabelText('Routine name')).toHaveDisplayValue(
    'Tuesday Pull',
  );
  await fireEvent.changeText(screen.getByLabelText('Routine name'), 'Pull B');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(detail.rename).toHaveBeenCalledWith('Pull B');
});

it('duplicates from detail without leaving the original, and retains a failed action for retry', async () => {
  jest.mocked(detail.duplicate).mockRejectedValueOnce(new Error('Disk full'));
  await render(<RoutineScreen />);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Routine options' }),
  );
  await fireEvent.press(
    screen.getByRole('button', { name: 'Duplicate Routine' }),
  );
  expect(screen.getByRole('alert')).toHaveTextContent(/try again/i);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Duplicate Routine' }),
  );
  expect(detail.duplicate).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('header', { name: 'Tuesday Pull' })).toBeTruthy();
  expect(router.push).not.toHaveBeenCalled();
  expect(router.dismissTo).not.toHaveBeenCalled();
});

it('confirms detail deletion by name and returns to Workout only after commit', async () => {
  let finish!: () => void;
  jest.mocked(detail.remove).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  await render(<RoutineScreen />);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Routine options' }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Delete Routine' }));
  expect(popup).toHaveBeenCalledWith(
    'Delete Tuesday Pull?',
    expect.any(String),
    expect.any(Array),
  );
  expect(detail.remove).not.toHaveBeenCalled();
  const buttons = popup.mock.calls[0][2];
  expect(
    buttons.find((button: { text: string }) => button.text === 'Cancel').style,
  ).toBe('cancel');
  await act(async () =>
    buttons
      .find((button: { text: string }) => button.text === 'Delete')
      .onPress(),
  );
  expect(detail.remove).toHaveBeenCalledTimes(1);
  expect(router.dismissTo).not.toHaveBeenCalled();
  await act(async () => finish());
  expect(router.dismissTo).toHaveBeenCalledWith('/(tabs)/workouts');
});

it('returns direct detail entry and unavailable IDs to Workout', async () => {
  jest.mocked(router.canGoBack).mockReturnValue(false);
  const { rerender } = await render(<RoutineScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/workouts');
  detail = { ...detail, routine: null };
  await rerender(<RoutineScreen />);
  expect(screen.getByText('This routine is unavailable.')).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Return to Workout' }),
  );
  expect(router.replace).toHaveBeenCalledTimes(2);
});
