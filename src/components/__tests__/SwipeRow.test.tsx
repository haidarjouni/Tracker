import { describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { getAnimatedStyle } from 'react-native-reanimated';
import { Collapsible, SwipeRow } from '../SwipeRow';

function row(props: { onPress?: () => void; onDelete?: () => void; leaving?: boolean; resetKey?: number }) {
  return (
    <GestureHandlerRootView>
      <SwipeRow
        resetKey={props.resetKey}
        accessibilityLabel="Weight, 82.4 kilograms, Tuesday 1 December."
        accessibilityHint="Opens the entry to edit."
        onPress={props.onPress ?? jest.fn()}
        onDelete={props.onDelete ?? jest.fn()}
        leaving={props.leaving ?? false}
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
    await rerender(row({ leaving: true, resetKey: 1 }));
    await rerender(row({ leaving: false, resetKey: 2 }));
    expect(styleOf(screen.getByTestId('swipe-row', hidden)).transform?.[0].translateX).toBe(0);
    expect(styleOf(screen.getByTestId('swipe-slot', hidden)).opacity).toBe(0);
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

  test('a restored entry in a recycled cell opens', async () => {
    jest.useFakeTimers();
    const tree = (resetKey: number, entering: boolean) => (
      <Collapsible leaving={false} resetKey={resetKey} entering={entering}>
        <Text>Row</Text>
      </Collapsible>
    );
    const { rerender } = await render(tree(1, false));
    await rerender(tree(2, true));
    await act(() => jest.advanceTimersByTime(2000));
    const styleOf = getAnimatedStyle as unknown as (c: unknown) => Record<string, unknown>;
    expect(styleOf(screen.getByTestId('collapsible'))).toMatchObject({ opacity: 1 });
    jest.useRealTimers();
  });

  test('another leaving entry in a recycled cell still collapses', async () => {
    jest.useFakeTimers();
    const tree = (resetKey: number) => (
      <Collapsible leaving resetKey={resetKey}>
        <Text>Row</Text>
      </Collapsible>
    );
    const { rerender } = await render(tree(1));
    await act(() => jest.advanceTimersByTime(2000));
    await rerender(tree(2));
    await act(() => jest.advanceTimersByTime(2000));
    const styleOf = getAnimatedStyle as unknown as (c: unknown) => Record<string, unknown>;
    expect(styleOf(screen.getByTestId('collapsible'))).toMatchObject({ opacity: 0 });
    jest.useRealTimers();
  });

  test('opens at once for a new resetKey after leaving', async () => {
    jest.useFakeTimers();
    const tree = (leaving: boolean, resetKey: number) => (
      <Collapsible leaving={leaving} resetKey={resetKey}>
        <Text testID="content">Row</Text>
      </Collapsible>
    );
    const { rerender } = await render(tree(true, 1));
    await act(() => jest.advanceTimersByTime(300));
    const styleOf = getAnimatedStyle as unknown as (c: unknown) => Record<string, unknown>;
    expect((styleOf(screen.getByTestId('collapsible')).opacity as number) < 1).toBe(true);
    await rerender(tree(false, 2));
    expect(styleOf(screen.getByTestId('collapsible'))).toMatchObject({ opacity: 1 });
    jest.useRealTimers();
  });
});
