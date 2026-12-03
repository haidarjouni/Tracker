import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Measurement } from '@/db/measurements';
import { StepsTodayCard } from '../StepsTodayCard';

const TODAY = '2026-12-03';
const steps = (date: string, value: number): Measurement => ({ id: 0, type: 'steps', date, value, created_at: '' });

async function setup(entries: Measurement[], target = 10000) {
  const onLog = jest.fn();
  const onEdit = jest.fn();
  await render(<StepsTodayCard today={TODAY} entries={entries} target={target} onLog={onLog} onEdit={onEdit} />);
  return { onLog, onEdit };
}

const progress = () => screen.getByRole('progressbar').props.accessibilityValue.text;
const hidden = { includeHiddenElements: true };

describe('StepsTodayCard', () => {
  test('never logged', async () => {
    const { onLog } = await setup([]);
    expect(screen.getByText('No steps logged yet.')).toBeTruthy();
    expect(progress()).toBe('Steps today, not logged yet. Target 10,000.');
    await fireEvent.press(screen.getByRole('button', { name: "Log today's steps" }));
    expect(onLog).toHaveBeenCalled();
  });

  test('not logged today, yesterday logged', async () => {
    await setup([steps('2026-12-02', 9812)]);
    expect(screen.getByText('Yesterday: 9,812')).toBeTruthy();
    expect(screen.getByText('of 10,000', hidden)).toBeTruthy();
  });

  test('not logged today, last entry older', async () => {
    await setup([steps('2026-11-28', 9812)]);
    // Device locale; en-GB reads "Sat 28 Nov".
    expect(screen.getByText(/^Last: 9,812, Sat.*28/)).toBeTruthy();
  });

  test('logged today, below target', async () => {
    const { onEdit } = await setup([steps('2026-12-02', 9812), steps(TODAY, 6240)]);
    expect(progress()).toBe('Steps today, 6,240 of 10,000, 62 percent.');
    expect(screen.queryByText('Goal hit', hidden)).toBeNull();
    expect(screen.queryByRole('button', { name: "Log today's steps" })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: "Edit today's steps, 6,240 steps" }));
    expect(onEdit).toHaveBeenCalled();
  });

  test('percent rounds down', async () => {
    await setup([steps(TODAY, 9996)]);
    expect(progress()).toBe('Steps today, 9,996 of 10,000, 99 percent.');
  });

  test('percent has no float error', async () => {
    await setup([steps(TODAY, 2900)]);
    expect(progress()).toBe('Steps today, 2,900 of 10,000, 29 percent.');
  });

  test('goal hit', async () => {
    await setup([steps(TODAY, 12480)]);
    expect(progress()).toBe('Steps today, 12,480 of 10,000, goal hit.');
    expect(screen.getByText('Goal hit', hidden)).toBeTruthy();
  });

  test('follows the target', async () => {
    await setup([steps(TODAY, 10000)], 12000);
    expect(screen.getByText('of 12,000', hidden)).toBeTruthy();
    expect(progress()).toBe('Steps today, 10,000 of 12,000, 83 percent.');
  });
});
