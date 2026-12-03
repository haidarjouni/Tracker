import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { BackupCelebration } from '../BackupCelebration';

let mockReduced = false;
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<{ default: unknown }>('react-native-reanimated');
  return { ...actual, __esModule: true, default: actual.default, useReducedMotion: () => mockReduced };
});

const handlers: (() => unknown)[] = [];
jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
  handlers.push(() => handler({} as never));
  return { remove: () => {} };
});

const counts = { weight: 365, waist: 52, steps: 340 };
const hidden = { includeHiddenElements: true };

describe('BackupCelebration', () => {
  test('headline, sub-line, counts spoken in full, Nice! closes', async () => {
    const onClose = jest.fn();
    await render(<BackupCelebration open counts={counts} onClose={onClose} onClosed={jest.fn()} />);
    expect(screen.getByRole('heading', { name: 'Data backed up!' })).toBeTruthy();
    expect(screen.getByText('Your progress is safe.')).toBeTruthy();
    expect(screen.getByLabelText('365 weigh-ins, 52 waist measurements, 340 step days')).toBeTruthy();
    expect(screen.getByTestId('confetti', hidden)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Nice!' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('Back closes', async () => {
    const onClose = jest.fn();
    await render(<BackupCelebration open counts={counts} onClose={onClose} onClosed={jest.fn()} />);
    expect(handlers.at(-1)?.()).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('no entries: settings line instead of counts', async () => {
    await render(
      <BackupCelebration open counts={{ weight: 0, waist: 0, steps: 0 }} onClose={jest.fn()} onClosed={jest.fn()} />,
    );
    expect(screen.getByText('Your settings are saved.')).toBeTruthy();
  });

  test('reduced motion: no confetti, content still there', async () => {
    mockReduced = true;
    await render(<BackupCelebration open counts={counts} onClose={jest.fn()} onClosed={jest.fn()} />);
    expect(screen.queryByTestId('confetti', hidden)).toBeNull();
    // Counts show their final values at once (no count-up).
    expect(screen.getByDisplayValue('365', hidden)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Nice!' })).toBeTruthy();
    mockReduced = false;
  });
});
