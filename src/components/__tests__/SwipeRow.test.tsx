import { describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { getAnimatedStyle } from 'react-native-reanimated';
import { SwipeRow } from '../SwipeRow';

function row(props: { onPress?: () => void; onDelete?: () => void; resetKey?: number }) {
  return (
    <GestureHandlerRootView>
      <SwipeRow
        resetKey={props.resetKey}
        accessibilityLabel="Weight, 82.4 kilograms, Tuesday 1 December."
        accessibilityHint="Opens the entry to edit."
        onPress={props.onPress ?? jest.fn()}
        onDelete={props.onDelete ?? jest.fn()}
      >
        <Text>82.4 kg</Text>
      </SwipeRow>
    </GestureHandlerRootView>
  );
}
const renderRow = (props: Parameters<typeof row>[0]) => render(row(props));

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

describe('SwipeRow recycling', () => {
  test('returns to rest when resetKey changes', async () => {
    const hidden = { includeHiddenElements: true };
    const styleOf = getAnimatedStyle as unknown as (c: unknown) => { transform?: { translateX: number }[]; opacity?: number };
    const { rerender } = await renderRow({ resetKey: 1 });
    await fireEvent(screen.getByTestId('swipe-box', hidden), 'layout', { nativeEvent: { layout: { width: 400, height: 72 } } });
    await fireEvent(screen.getByRole('button'), 'focus');
    const pan = createGestureController('swipe-pan');
    await act(async () => {
      pan.begin();
      pan.activate();
      pan.update({ translationX: -200 });
    });
    expect(styleOf(screen.getByTestId('swipe-row', hidden)).transform?.[0].translateX).toBeLessThan(0);
    expect(styleOf(screen.getByTestId('swipe-slot', hidden)).opacity).toBe(1);
    expect(screen.getByTestId('focus-ring', hidden)).toBeTruthy();
    await rerender(row({ resetKey: 2 }));
    expect(styleOf(screen.getByTestId('swipe-row', hidden)).transform?.[0].translateX).toBe(0);
    expect(styleOf(screen.getByTestId('swipe-slot', hidden)).opacity).toBe(0);
    expect(screen.queryByTestId('focus-ring', hidden)).toBeNull();
  });
});
