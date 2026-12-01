import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Sheet } from '../Sheet';

function renderSheet(open: boolean, onDismiss = () => {}) {
  return render(
    <GestureHandlerRootView>
      <Sheet open={open} onDismiss={onDismiss} title="Log weight" footer={<Text>Footer</Text>}>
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
});
