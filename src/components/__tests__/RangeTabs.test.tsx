import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { RangeTabs } from '../RangeTabs';

const items = [
  { value: 'weight' as const, label: 'Weight' },
  { value: 'waist' as const, label: 'Waist' },
  { value: '1w' as const, label: '1W', a11yLabel: '1 week' },
];
type V = (typeof items)[number]['value'];

const tabs = (value: V, onChange: (v: V) => void) => (
  <RangeTabs items={items} value={value} onChange={onChange} accessibilityLabel="Entry type" />
);
const advance = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

afterEach(() => {
  jest.useRealTimers();
});

describe('RangeTabs', () => {
  test('press changes selection', async () => {
    const onChange = jest.fn();
    await render(tabs('weight', onChange));
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('waist'));
  });

  test('marks the pressed tab selected before onChange runs', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    await render(tabs('weight', onChange));
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    expect(screen.getByRole('tab', { name: 'Waist', selected: true })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    await advance(20);
    expect(onChange).toHaveBeenCalledWith('waist');
  });

  test('follows an outside value change', async () => {
    const view = await render(tabs('weight', () => {}));
    await view.rerender(tabs('waist', () => {}));
    expect(screen.getByRole('tab', { name: 'Waist', selected: true })).toBeTruthy();
  });

  test('snaps back when the parent keeps its value', async () => {
    jest.useFakeTimers();
    await render(tabs('weight', () => {}));
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    await advance(20);
    expect(screen.getByRole('tab', { name: 'Waist', selected: true })).toBeTruthy();
    await advance(1000);
    expect(screen.getByRole('tab', { name: 'Weight', selected: true })).toBeTruthy();
  });

  test('keeps the pick when the parent adopts it late', async () => {
    jest.useFakeTimers();
    const view = await render(tabs('weight', () => {}));
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    await advance(20);
    await advance(500);
    await view.rerender(tabs('waist', () => {}));
    await advance(1000);
    expect(screen.getByRole('tab', { name: 'Waist', selected: true })).toBeTruthy();
  });

  test('last of two quick taps wins', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    await render(tabs('weight', onChange));
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    await fireEvent.press(screen.getByRole('tab', { name: '1 week' }));
    await advance(20);
    expect(onChange).toHaveBeenLastCalledWith('1w');
    expect(screen.getByRole('tab', { name: '1 week', selected: true })).toBeTruthy();
  });

  test('re-tapping the selected item still reports it', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    await render(tabs('weight', onChange));
    await fireEvent.press(screen.getByRole('tab', { name: 'Weight' }));
    await advance(20);
    expect(onChange).toHaveBeenCalledWith('weight');
  });

  test('exposes tabs with selected state', async () => {
    await render(tabs('waist', () => {}));
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('tab', { name: 'Waist', selected: true })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Weight', selected: false })).toBeTruthy();
    expect(screen.getByRole('tab', { name: '1 week' })).toBeTruthy();
  });
});
