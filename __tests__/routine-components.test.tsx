import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { NameDialog } from '@/features/workouts/components/NameDialog';
import { RoutineCard } from '@/features/workouts/components/RoutineCard';
import { RoutineGroupHeader } from '@/features/workouts/components/RoutineGroupHeader';
import { RoutineMenu } from '@/features/workouts/components/RoutineMenu';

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

it('rejects blank names, trims saves, and cancels without saving', async () => {
  const save = jest.fn().mockResolvedValue(undefined);
  const close = jest.fn();
  await render(
    <NameDialog
      title="New Routine"
      label="Routine name"
      onSave={save}
      onClose={close}
    />,
  );
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Routine name'), '   ');
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(close).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
  await fireEvent.changeText(
    screen.getByLabelText('Routine name'),
    '  Tuesday Pull  ',
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith('Tuesday Pull'));
  expect(close).toHaveBeenCalledTimes(2);
});

it('retains the entered name after save failure and permits retry', async () => {
  const save = jest
    .fn()
    .mockRejectedValueOnce(new Error('Disk full'))
    .mockResolvedValue(undefined);
  const close = jest.fn();
  await render(
    <NameDialog
      title="Edit Routine"
      label="Routine name"
      initialName="Pull"
      onSave={save}
      onClose={close}
    />,
  );
  await fireEvent.changeText(screen.getByLabelText('Routine name'), 'Pull A');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByRole('alert')).toHaveTextContent(/try again/i);
  expect(screen.getByLabelText('Routine name')).toHaveDisplayValue('Pull A');
  expect(close).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(save).toHaveBeenCalledTimes(2);
  expect(close).toHaveBeenCalledTimes(1);
});

it('prevents rapid dialog submissions while the first save commits', async () => {
  let finish!: () => void;
  const save = jest.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const close = jest.fn();
  await render(
    <NameDialog
      title="New Folder"
      label="Folder name"
      initialName="PPL"
      onSave={save}
      onClose={close}
    />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  await fireEvent(screen.getByLabelText('Folder name'), 'submitEditing');
  expect(save).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  expect(close).toHaveBeenCalledTimes(1);
});

it('shows the selected routine name and exactly the three required menu actions', async () => {
  const close = jest.fn();
  const actions = [
    { title: 'Duplicate Routine', icon: 'duplicate' as const },
    { title: 'Edit Routine', icon: 'edit' as const },
    { title: 'Delete Routine', icon: 'close' as const, destructive: true },
  ].map((action) => ({ ...action, onPress: jest.fn() }));
  await render(
    <RoutineMenu name="Tuesday Pull" actions={actions} onClose={close} />,
  );
  expect(screen.getByRole('header', { name: 'Tuesday Pull' })).toBeTruthy();
  expect(
    screen
      .getAllByRole('button')
      .filter((button) => button.props.accessibilityLabel !== 'Dismiss options')
      .map((button) => button.props.accessibilityLabel),
  ).toEqual(actions.map((action) => action.title));
  await fireEvent.press(screen.getByRole('button', { name: 'Edit Routine' }));
  expect(actions[1].onPress).toHaveBeenCalledTimes(1);
  expect(actions[0].onPress).not.toHaveBeenCalled();
  expect(close).toHaveBeenCalledTimes(1);
});

it('dismisses the bottom sheet without running an action and retains failed actions for retry', async () => {
  const close = jest.fn();
  const action = jest
    .fn()
    .mockRejectedValueOnce(new Error('Disk full'))
    .mockResolvedValue(undefined);
  await render(
    <RoutineMenu
      name="Pull"
      actions={[
        { title: 'Duplicate Routine', icon: 'duplicate', onPress: action },
      ]}
      onClose={close}
    />,
  );
  await fireEvent.press(
    screen.getByRole('button', {
      name: 'Dismiss options',
      includeHiddenElements: true,
    }),
  );
  expect(action).not.toHaveBeenCalled();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Duplicate Routine' }),
  );
  expect(screen.getByRole('alert')).toHaveTextContent(/try again/i);
  expect(close).toHaveBeenCalledTimes(1);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Duplicate Routine' }),
  );
  expect(close).toHaveBeenCalledTimes(2);
});

const routine = { id: 'pull', name: 'Pull', folderId: null, position: 0 };
const cardProps = () => ({
  routine,
  organizing: false,
  disabled: false,
  first: false,
  last: false,
  onOpen: jest.fn(),
  onMenu: jest.fn(),
  onMoveUp: jest.fn(),
  onMoveDown: jest.fn(),
  onMoveFolder: jest.fn(),
});

it('keeps card navigation separate from its menu and disabled Start control', async () => {
  const props = cardProps();
  await render(<RoutineCard {...props} />);
  expect(screen.getByText('No exercises yet')).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Options for Pull' }),
  );
  expect(props.onMenu).toHaveBeenCalledTimes(1);
  expect(props.onOpen).not.toHaveBeenCalled();
  const start = screen.getByRole('button', { name: 'Start Routine Pull' });
  expect(start).toBeDisabled();
  await fireEvent.press(start);
  expect(props.onOpen).not.toHaveBeenCalled();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Open routine Pull' }),
  );
  expect(props.onOpen).toHaveBeenCalledTimes(1);
});

it('exposes non-drag organization with boundary controls disabled', async () => {
  const props = { ...cardProps(), organizing: true, first: true };
  await render(<RoutineCard {...props} />);
  expect(
    screen.getByRole('button', { name: 'Open routine Pull' }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Options for Pull' }),
  ).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Move Pull up' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Move Pull down' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Move Pull to folder' }),
  );
  expect(props.onMoveDown).toHaveBeenCalledTimes(1);
  expect(props.onMoveFolder).toHaveBeenCalledTimes(1);
});

it('keeps empty group headers accessible and hides folder options for My Routines', async () => {
  const group = {
    id: null,
    name: 'My Routines',
    position: -1,
    expanded: false,
    routines: [],
  };
  const onToggle = jest.fn();
  const onMenu = jest.fn();
  const { rerender } = await render(
    <RoutineGroupHeader
      group={group}
      disabled={false}
      onToggle={onToggle}
      onMenu={onMenu}
    />,
  );
  expect(
    screen.getByRole('button', { name: 'My Routines (0)' }).props
      .accessibilityState,
  ).toMatchObject({ expanded: false });
  expect(screen.queryByLabelText('Options for folder My Routines')).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', { name: 'My Routines (0)' }),
  );
  expect(onToggle).toHaveBeenCalledTimes(1);
  await rerender(
    <RoutineGroupHeader
      group={{ ...group, id: 'ppl', name: 'PPL', expanded: true }}
      disabled={false}
      onToggle={onToggle}
      onMenu={onMenu}
    />,
  );
  await fireEvent.press(
    screen.getByRole('button', { name: 'Options for folder PPL' }),
  );
  expect(onMenu).toHaveBeenCalledTimes(1);
});
