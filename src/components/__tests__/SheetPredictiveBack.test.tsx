import { describe, expect, jest, test } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { Keyboard, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Dialog } from '../Dialog';
import { Sheet } from '../Sheet';

type Listener = (e?: { progress: number }) => void;
const mockListeners: Record<string, Set<Listener>> = {};
const fire = (name: string) => mockListeners[name]?.forEach((cb) => cb());
const mockHolds = { count: 0 };
jest.mock('../../../modules/predictive-back', () => ({
  isAvailable: true,
  hold: () => {
    mockHolds.count += 1;
    return () => (mockHolds.count -= 1);
  },
  addListener: (name: string, cb: Listener) => {
    (mockListeners[name] ??= new Set()).add(cb);
    return { remove: () => mockListeners[name].delete(cb) };
  },
}));

function ui(dialog: boolean, onDismiss: () => void, onCancel: () => void) {
  return (
    <GestureHandlerRootView>
      <Sheet open onDismiss={onDismiss} title="Log weight" footer={<Text>Footer</Text>}>
        <Text>Body</Text>
      </Sheet>
      <Dialog open={dialog} title="Delete this entry?" body="b" confirmLabel="Delete" cancelLabel="Cancel" onConfirm={() => {}} onCancel={onCancel} />
    </GestureHandlerRootView>
  );
}

describe('Sheet predictive back', () => {
  test('commit dismisses the sheet, or only cancels a dialog on top', async () => {
    const onDismiss = jest.fn();
    const onCancel = jest.fn();
    const view = await render(ui(false, onDismiss, onCancel));
    expect(mockHolds.count).toBe(1);
    await act(async () => fire('onBackCommitted'));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    await view.rerender(ui(true, onDismiss, onCancel));
    expect(mockHolds.count).toBe(2);
    await act(async () => fire('onBackCommitted'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  test('with the keyboard up, commit hides the keyboard and keeps the sheet', async () => {
    const onDismiss = jest.fn();
    await render(ui(false, onDismiss, () => {}));
    const visible = jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    const dismissKb = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    await act(async () => fire('onBackCommitted'));
    expect(dismissKb).toHaveBeenCalledTimes(1);
    expect(onDismiss).not.toHaveBeenCalled();
    visible.mockRestore();
    dismissKb.mockRestore();
  });

  test('no hold while the keyboard is up', async () => {
    const visible = jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    const before = mockHolds.count;
    await render(ui(false, () => {}, () => {}));
    expect(mockHolds.count).toBe(before);
    visible.mockRestore();
  });
});
