import { describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SettingsRow } from '../SettingsRow';

const exportRow = (props: { busy?: boolean; disabled?: boolean; onPress?: () => void }) => (
  <SettingsRow
    label="Export data"
    description="Saves a copy to your folder"
    chevron={false}
    accessibilityLabel="Export data, saves a copy to your folder"
    onPress={props.onPress ?? jest.fn()}
    busy={props.busy}
    disabled={props.disabled}
  />
);

describe('SettingsRow', () => {
  test('two-line row with a description presses', async () => {
    const onPress = jest.fn();
    await render(exportRow({ onPress }));
    expect(screen.getByText('Saves a copy to your folder')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Export data, saves a copy to your folder' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('busy: presses ignored, busy state, spinner only after 200 ms', async () => {
    jest.useFakeTimers();
    const onPress = jest.fn();
    await render(exportRow({ busy: true, onPress }));
    const row = screen.getByRole('button');
    expect(row.props.accessibilityState).toEqual({ busy: true, disabled: false });
    // The trailing slot is hidden from TalkBack.
    const hidden = { includeHiddenElements: true };
    expect(screen.queryByTestId('row-spinner', hidden)).toBeNull();
    await act(() => jest.advanceTimersByTime(200));
    expect(screen.getByTestId('row-spinner', hidden)).toBeTruthy();
    await fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  test('blocked by another operation: disabled, presses ignored', async () => {
    const onPress = jest.fn();
    await render(exportRow({ disabled: true, onPress }));
    const row = screen.getByRole('button');
    expect(row.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(row);
    expect(onPress).not.toHaveBeenCalled();
  });
});
