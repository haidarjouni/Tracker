import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Sheet } from '../Sheet';

function renderSheet(open: boolean, onDismiss = () => {}, locked = false) {
  return render(
    <GestureHandlerRootView>
      <Sheet open={open} onDismiss={onDismiss} locked={locked} title="Log weight" footer={<Text>Footer</Text>}>
        <Text>Body</Text>
      </Sheet>
    </GestureHandlerRootView>,
  );
}

describe('Sheet', () => {
  test('renders title, body, footer when open', async () => {
    await renderSheet(true);
    expect(screen.getByText('Log weight')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(screen.getByText('Footer')).toBeTruthy();
  });

  test('close button dismisses', async () => {
    const onDismiss = jest.fn();
    await renderSheet(true, onDismiss);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  test('renders nothing when never opened', async () => {
    await renderSheet(false);
    expect(screen.queryByText('Log weight')).toBeNull();
  });

  test('back press dismisses while open', async () => {
    const listeners: (() => boolean | null | undefined)[] = [];
    const add = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'hardwareBackPress') listeners.push(() => handler({} as never));
      return { remove: () => {} };
    });
    const onDismiss = jest.fn();
    await renderSheet(true, onDismiss);
    expect(listeners).toHaveLength(1);
    expect(listeners[0]()).toBe(true);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    add.mockRestore();
  });

  test('locked ignores Close and Back', async () => {
    const handlers: (() => boolean | null | undefined)[] = [];
    const add = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
      handlers.push(() => handler({} as never));
      return { remove: () => {} };
    });
    const onDismiss = jest.fn();
    await renderSheet(true, onDismiss, true);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(handlers.at(-1)?.()).toBe(true);
    expect(onDismiss).not.toHaveBeenCalled();
    add.mockRestore();
  });

  test('Back while closing is consumed and does nothing', async () => {
    const handlers: (() => boolean | null | undefined)[] = [];
    const add = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
      handlers.push(() => handler({} as never));
      return { remove: () => {} };
    });
    const onDismiss = jest.fn();
    const view = await renderSheet(true, onDismiss);
    await view.rerender(
      <GestureHandlerRootView>
        <Sheet open={false} onDismiss={onDismiss} title="Log weight" footer={<Text>Footer</Text>}>
          <Text>Body</Text>
        </Sheet>
      </GestureHandlerRootView>,
    );
    expect(handlers.at(-1)?.()).toBe(true);
    expect(onDismiss).not.toHaveBeenCalled();
    add.mockRestore();
  });
});
