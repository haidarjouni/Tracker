import { describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { Dialog } from '../Dialog';

// Records Back listeners; pressBack fires the latest like a hardware Back press.
const handlers: (() => unknown)[] = [];
jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
  handlers.push(() => handler({} as never));
  return { remove: () => {} };
});
const pressBack = () => handlers.at(-1)?.();

describe('Dialog', () => {
  test('confirm and cancel', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(
      <Dialog
        open
        title="Delete this entry?"
        body="82.4 kg for today will be removed."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={onConfirm}
        onCancel={onCancel}
        destructive
      />,
    );
    await fireEvent.press(screen.getByText('Delete'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  test('alert variant: one button, Back = that button', async () => {
    const onConfirm = jest.fn();
    await render(<Dialog open title="Can't import this file" body="Nothing was changed." confirmLabel="OK" onConfirm={onConfirm} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    pressBack();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('busy: Back does nothing', async () => {
    const onCancel = jest.fn();
    await render(
      <Dialog open busy title="Import backup?" body="…" confirmLabel="Import" cancelLabel="Cancel" onConfirm={jest.fn()} onCancel={onCancel} />,
    );
    pressBack();
    expect(onCancel).not.toHaveBeenCalled();
  });

  test('onClosed fires once, after the exit motion', async () => {
    jest.useFakeTimers();
    const onClosed = jest.fn();
    const dialog = (open: boolean) => (
      <Dialog open={open} title="Can't import this file" body="…" confirmLabel="OK" onConfirm={jest.fn()} onClosed={onClosed} />
    );
    await render(dialog(true));
    await act(() => jest.advanceTimersByTime(1000));
    expect(onClosed).not.toHaveBeenCalled();
    await screen.rerender(dialog(false));
    await act(() => jest.advanceTimersByTime(1000));
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Can't import this file")).toBeNull();
    jest.useRealTimers();
  });
});
