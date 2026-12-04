import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ChoiceGroup } from '../ChoiceGroup';

const items = [
  { value: 'today' as const, label: 'Today' },
  { value: 'yesterday' as const, label: 'Yesterday' },
  { value: 'other' as const, label: 'Other date', icon: 'calendar' as const },
];
type V = (typeof items)[number]['value'];

const group = (value: V, onChange: (v: V) => void) => (
  <ChoiceGroup variant="hug" label="Date" items={items} value={value} onChange={onChange} />
);
const advance = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

afterEach(() => {
  jest.useRealTimers();
});

describe('ChoiceGroup', () => {
  test('selects on press', async () => {
    const onChange = jest.fn();
    await render(<ChoiceGroup variant="hug" label="Date" items={items} value="today" onChange={onChange} />);
    await fireEvent.press(screen.getByText('Yesterday'));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('yesterday', expect.any(Function)));
  });

  test('marks the pressed item selected before onChange runs', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    await render(group('today', onChange));
    await fireEvent.press(screen.getByText('Yesterday'));
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: true })).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    await advance(20);
    expect(onChange).toHaveBeenCalledWith('yesterday', expect.any(Function));
  });

  test('follows an outside value change', async () => {
    const screenView = await render(group('today', () => {}));
    await screenView.rerender(group('other', () => {}));
    expect(screen.getByRole('radio', { name: 'Other date', checked: true })).toBeTruthy();
  });

  test('snaps back when the parent keeps its value', async () => {
    jest.useFakeTimers();
    await render(group('today', () => {}));
    await fireEvent.press(screen.getByText('Yesterday'));
    await advance(20);
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: true })).toBeTruthy();
    await advance(1000);
    expect(screen.getByRole('radio', { name: 'Today', checked: true })).toBeTruthy();
  });

  test('keeps the pick when the parent adopts it late', async () => {
    jest.useFakeTimers();
    const view = await render(group('today', () => {}));
    await fireEvent.press(screen.getByText('Yesterday'));
    await advance(20);
    await advance(500);
    await view.rerender(group('yesterday', () => {}));
    await advance(1000);
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: true })).toBeTruthy();
  });

  test('last of two quick taps wins', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    await render(group('today', onChange));
    await fireEvent.press(screen.getByText('Yesterday'));
    await fireEvent.press(screen.getByText('Other date'));
    await advance(20);
    expect(onChange).toHaveBeenLastCalledWith('other', expect.any(Function));
    expect(screen.getByRole('radio', { name: 'Other date', checked: true })).toBeTruthy();
  });

  test('re-tapping the selected item still reports it', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    await render(group('today', onChange));
    await fireEvent.press(screen.getByText('Today'));
    await advance(20);
    expect(onChange).toHaveBeenCalledWith('today', expect.any(Function));
  });

  test('onPick fires on the press, before onChange', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    const onPick = jest.fn();
    await render(
      <ChoiceGroup variant="hug" label="Date" items={items} value="today" onChange={onChange} onPick={onPick} />,
    );
    await fireEvent.press(screen.getByText('Yesterday'));
    expect(onPick).toHaveBeenCalledWith('yesterday');
    expect(onChange).not.toHaveBeenCalled();
    await advance(20);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('instant={false} calls onChange synchronously and does not mark the item before value changes', async () => {
    const onChange = jest.fn();
    await render(
      <ChoiceGroup variant="hug" label="Date" items={items} value="today" onChange={onChange} instant={false} />,
    );
    await fireEvent.press(screen.getByText('Yesterday'));
    expect(onChange).toHaveBeenCalledWith('yesterday', expect.any(Function));
    expect(screen.getByRole('radio', { name: 'Today', checked: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: false })).toBeTruthy();
  });

  test('a second tap on a rejected item still snaps back', async () => {
    jest.useFakeTimers();
    await render(group('today', () => {}));
    await fireEvent.press(screen.getByText('Yesterday'));
    await advance(20);
    await fireEvent.press(screen.getByText('Yesterday'));
    await advance(1020);
    expect(screen.getByRole('radio', { name: 'Today', checked: true })).toBeTruthy();
  });

  test('unmounting within the frame drops onChange', async () => {
    jest.useFakeTimers();
    const onChange = jest.fn();
    const view = await render(group('today', onChange));
    await fireEvent.press(screen.getByText('Yesterday'));
    await view.unmount();
    await advance(2000);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('exposes radios', async () => {
    await render(<ChoiceGroup variant="hug" label="Date" items={items} value="today" onChange={() => {}} />);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Today', checked: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: false })).toBeTruthy();
  });

  test('nothing selected', async () => {
    await render(<ChoiceGroup variant="fill" label="Direction" items={items} value={null} onChange={() => {}} />);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  });
});
