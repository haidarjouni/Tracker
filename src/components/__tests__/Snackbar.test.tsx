import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { Snackbar, type SnackbarMessage } from '../Snackbar';

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'getRecommendedTimeoutMillis').mockImplementation((ms) => Promise.resolve(ms));
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const flush = () => act(async () => {});

describe('Snackbar', () => {
  test('auto hides after the hold', async () => {
    const onHidden = jest.fn();
    await render(<Snackbar message={{ id: 1, text: 'Weight saved: 82.4 kg for yesterday' }} onHidden={onHidden} delay={0} />);
    await flush();
    await act(async () => jest.advanceTimersByTime(3999));
    expect(onHidden).not.toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(1));
    expect(onHidden).toHaveBeenCalledWith(1);
  });

  test('undo is one shot', async () => {
    const onPress = jest.fn();
    const msg: SnackbarMessage = { id: 2, text: 'Entry deleted', action: { label: 'Undo', a11yLabel: 'Undo delete', onPress } };
    await render(<Snackbar message={msg} onHidden={() => {}} delay={0} />);
    await flush();
    const undo = screen.getByRole('button', { name: 'Undo delete' });
    await fireEvent.press(undo);
    await fireEvent.press(undo);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('stays with a screen reader', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    const onHidden = jest.fn();
    await render(<Snackbar message={{ id: 3, text: 'Goal cleared' }} onHidden={onHidden} delay={0} />);
    await flush();
    await act(async () => jest.advanceTimersByTime(20000));
    expect(onHidden).not.toHaveBeenCalled();
  });
});
