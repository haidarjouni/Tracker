import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { WaistGoal } from '@/lib/goal';
import type { Entry } from '@/lib/stats';
import { WaistCard } from '../WaistCard';

const TODAY = '2026-12-01';
const two: Entry[] = [
  { date: '2026-11-22', value: 92 },
  { date: '2026-11-29', value: 91 },
];

async function setup(entries: Entry[], goal: WaistGoal | null, units: 'metric' | 'imperial' = 'metric') {
  const onEdit = jest.fn();
  const onEditGoal = jest.fn();
  await render(
    <GestureHandlerRootView>
      <WaistCard entries={entries} goal={goal} units={units} today={TODAY} onEdit={onEdit} onEditGoal={onEditGoal} />
    </GestureHandlerRootView>,
  );
  return { onEdit, onEditGoal };
}

describe('WaistCard', () => {
  test('no goal', async () => {
    await setup(two, null);
    expect(screen.getByLabelText('Latest waist, 91.0 centimetres, measured 2 days ago.')).toBeTruthy();
    expect(screen.getByLabelText('To target, no waist goal set. Optional, set in Settings.')).toBeTruthy();
    expect(screen.getByText('Optional, set in Settings')).toBeTruthy();
    expect(screen.getByLabelText('Change versus previous measurement, minus 1.0 centimetres.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Goal:/ })).toBeNull();
  });

  test('lose goal reached', async () => {
    const { onEditGoal } = await setup(two, { direction: 'lose', targetCm: 92 });
    expect(screen.getByLabelText('To target, reached.')).toBeTruthy();
    expect(screen.getByLabelText('Change versus previous measurement, minus 1.0 centimetres, toward your goal.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Goal: lose to 92.0 centimetres. Edit waist goal.' }));
    expect(onEditGoal).toHaveBeenCalled();
  });

  test('lose goal not reached shows the distance', async () => {
    await setup(two, { direction: 'lose', targetCm: 88 });
    expect(screen.getByLabelText('To target, 3.0 centimetres to go.')).toBeTruthy();
    expect(screen.getByText('to go')).toBeTruthy();
  });

  test('one entry', async () => {
    await setup([{ date: TODAY, value: 91 }], null);
    expect(screen.getByLabelText('Latest waist, 91.0 centimetres, measured today.')).toBeTruthy();
    expect(screen.getByText('Needs a second measurement')).toBeTruthy();
    expect(screen.getByLabelText('Change versus previous measurement, needs a second measurement.')).toBeTruthy();
  });

  test('maintain steady', async () => {
    await setup(
      [
        { date: '2026-11-22', value: 91.3 },
        { date: '2026-11-30', value: 91 },
      ],
      { direction: 'maintain', targetCm: 90.5 },
    );
    expect(screen.getByText('Steady')).toBeTruthy();
    expect(screen.getByLabelText('Change versus previous measurement, minus 0.3 centimetres, toward your goal.')).toBeTruthy();
    expect(screen.getByLabelText('To target, reached.')).toBeTruthy();
    expect(screen.getByText('yesterday')).toBeTruthy();
  });

  test('edit button edits the latest entry', async () => {
    const { onEdit } = await setup(two, null);
    await fireEvent.press(screen.getByRole('button', { name: 'Edit latest waist, 91.0 centimetres' }));
    expect(onEdit).toHaveBeenCalled();
  });

  test('imperial shows inches and the to-go in inches', async () => {
    await setup(two, { direction: 'lose', targetCm: 88 }, 'imperial');
    expect(screen.getByLabelText('Latest waist, 35.8 inches, measured 2 days ago.')).toBeTruthy();
    expect(screen.getByLabelText('To target, 1.2 inches to go.')).toBeTruthy();
    expect(screen.getByLabelText('Change versus previous measurement, minus 0.4 inches, toward your goal.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Goal: lose to 34.6 inches. Edit waist goal.' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit latest waist, 35.8 inches' })).toBeTruthy();
  });
});
