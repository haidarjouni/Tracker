import { describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { getAnimatedStyle } from 'react-native-reanimated';
import { Collapsible, SwipeRow } from '../SwipeRow';

function renderRow(props: { onPress?: () => void; onDelete?: () => void; leaving?: boolean }) {
  return render(
    <GestureHandlerRootView>
      <SwipeRow
        accessibilityLabel="Weight, 82.4 kilograms, Tuesday 1 December."
        accessibilityHint="Opens the entry to edit."
        onPress={props.onPress ?? jest.fn()}
        onDelete={props.onDelete ?? jest.fn()}
        leaving={props.leaving ?? false}
      >
        <Text>82.4 kg</Text>
      </SwipeRow>
    </GestureHandlerRootView>,
  );
}

describe('SwipeRow', () => {
  test('press opens the row', async () => {
    const onPress = jest.fn();
    await renderRow({ onPress });
    await fireEvent.press(screen.getByRole('button', { name: 'Weight, 82.4 kilograms, Tuesday 1 December.' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('custom action "Delete entry" deletes at once', async () => {
    const onDelete = jest.fn();
    await renderRow({ onDelete });
    const row = screen.getByRole('button');
    expect(row.props.accessibilityActions).toEqual([{ name: 'delete', label: 'Delete entry' }]);
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith('action');
  });

  test('a leaving row ignores presses and actions', async () => {
    const onPress = jest.fn();
    const onDelete = jest.fn();
    await renderRow({ onPress, onDelete, leaving: true });
    const row = screen.getByRole('button');
    await fireEvent.press(row);
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(onPress).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  test('keyboard focus draws the focus ring', async () => {
    await renderRow({});
    const hidden = { includeHiddenElements: true };
    expect(screen.queryByTestId('focus-ring', hidden)).toBeNull();
    await fireEvent(screen.getByRole('button'), 'focus');
    expect(screen.getByTestId('focus-ring', hidden)).toBeTruthy();
    await fireEvent(screen.getByRole('button'), 'blur');
    expect(screen.queryByTestId('focus-ring', hidden)).toBeNull();
  });
});

describe('Collapsible', () => {
  test('a delete that fails inside delay-follow reopens instead of collapsing', async () => {
    jest.useFakeTimers();
    const tree = (leaving: boolean) => (
      <Collapsible leaving={leaving}>
        <Text testID="content">Row</Text>
      </Collapsible>
    );
    const { rerender } = await render(tree(true));
    await act(() => jest.advanceTimersByTime(50));
    await rerender(tree(false));
    await act(() => jest.advanceTimersByTime(1000));
    const box = screen.getByTestId('collapsible');
    // The package types resolve to the web stub (no argument); the native Jest build takes the component.
    const styleOf = getAnimatedStyle as unknown as (c: unknown) => Record<string, unknown>;
    expect(styleOf(box)).toMatchObject({ opacity: 1 });
    jest.useRealTimers();
  });
});
