import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { migrateDbIfNeeded } from '@/db/migrations';
import { getGoal, getWaistGoal, saveGoal, saveWaistGoal } from '@/db/settings';
import { createTestDb } from '@/db/test-db';
import type { Goal, WaistGoal } from '@/lib/goal';
import { GoalForm } from '../GoalForm';

let db: SQLiteDatabase;

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function setup(goal: Goal | null = null, units: 'metric' | 'imperial' = 'metric') {
  const onSaved = jest.fn();
  const onCleared = jest.fn();
  await render(<GoalForm goal={goal} avg7={82.6} db={db} onSaved={onSaved} onCleared={onCleared} units={units} />);
  return { onSaved, onCleared };
}

const input = () => screen.getByLabelText('Target weight in kilograms');
const save = () => screen.getByRole('button', { name: 'Save' });
const lose = () => screen.getByRole('radio', { name: 'Lose weight' });

describe('GoalForm', () => {
  test('save disabled until both set', async () => {
    jest.useFakeTimers();
    await setup();
    expect(screen.getByText('Your 7-day average is 82.6 kg.')).toBeTruthy();
    await fireEvent.changeText(input(), '78');
    await act(async () => jest.advanceTimersByTime(300));
    expect(screen.getByText('Choose lose, gain or maintain.')).toBeTruthy();
    expect(save()).toBeDisabled();
    await fireEvent.changeText(input(), '');
    await fireEvent.press(lose());
    await act(async () => jest.advanceTimersByTime(20));
    expect(save()).toBeDisabled();
    await fireEvent.changeText(input(), '78');
    expect(save()).toBeEnabled();
  });

  test('preview', async () => {
    jest.useFakeTimers();
    await setup();
    await fireEvent.press(lose());
    await fireEvent.changeText(input(), '78');
    await act(async () => jest.advanceTimersByTime(299));
    expect(screen.queryByText('4.6 kg to go from your 7-day average of 82.6 kg.')).toBeNull();
    await act(async () => jest.advanceTimersByTime(1));
    expect(screen.getByText('4.6 kg to go from your 7-day average of 82.6 kg.')).toBeTruthy();
  });

  test('out of range', async () => {
    await setup();
    await fireEvent.press(lose());
    await fireEvent.changeText(input(), '500');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a target between 20 and 400 kg.')).toBeTruthy();
    expect(await getGoal(db)).toBeNull();
  });

  test('saves both', async () => {
    const { onSaved } = await setup();
    await fireEvent.press(lose());
    await fireEvent.changeText(input(), '78');
    await fireEvent.press(save());
    expect(await getGoal(db)).toEqual({ direction: 'lose', targetKg: 78 });
    expect(onSaved).toHaveBeenCalledWith({ direction: 'lose', targetKg: 78 }, true);
  });

  test('unchanged edit does not write', async () => {
    const goal: Goal = { direction: 'lose', targetKg: 78 };
    await saveGoal(db, goal);
    const run = jest.spyOn(db, 'runAsync');
    const { onSaved } = await setup(goal);
    expect(input().props.value).toBe('78.0');
    await fireEvent.press(save());
    expect(onSaved).toHaveBeenCalledWith(goal, false);
    expect(run).not.toHaveBeenCalled();
  });

  test('clear', async () => {
    const goal: Goal = { direction: 'maintain', targetKg: 80 };
    await saveGoal(db, goal);
    const { onCleared } = await setup(goal);
    await fireEvent.press(screen.getByRole('button', { name: 'Clear goal' }));
    expect(await getGoal(db)).toBeNull();
    expect(onCleared).toHaveBeenCalledWith(goal);
  });
  describe('imperial', () => {
    const lb = () => screen.getByLabelText('Target weight in pounds');

    test('preview, range and number errors in lb', async () => {
      jest.useFakeTimers();
      await setup(null, 'imperial');
      expect(screen.getByText('Your 7-day average is 182.1 lb.')).toBeTruthy();
      await fireEvent.press(lose());
      await fireEvent.changeText(lb(), '172');
      await act(async () => jest.advanceTimersByTime(300));
      expect(screen.getByText('10.1 lb to go from your 7-day average of 182.1 lb.')).toBeTruthy();
      await fireEvent.changeText(lb(), '20');
      await fireEvent.press(save());
      expect(await screen.findByText('Enter a target between 44.1 and 881.8 lb.')).toBeTruthy();
      await fireEvent.changeText(lb(), 'x');
      expect(await screen.findByText('Enter a number, like 172.0.')).toBeTruthy();
    });

    test('an untouched edit does not write or drift', async () => {
      const goal: Goal = { direction: 'lose', targetKg: 78 };
      await saveGoal(db, goal);
      const run = jest.spyOn(db, 'runAsync');
      const { onSaved } = await setup(goal, 'imperial');
      expect(lb().props.value).toBe('172.0');
      await fireEvent.press(save());
      expect(onSaved).toHaveBeenCalledWith(goal, false);
      expect(run).not.toHaveBeenCalled();
    });
  });
});

describe('GoalForm waist', () => {
  async function setupWaist(goal: WaistGoal | null = null, latestCm: number | null = 91, units: 'metric' | 'imperial' = 'metric') {
    const onSaved = jest.fn();
    const onCleared = jest.fn();
    await render(
      <GoalForm metric="waist" goal={goal} latestCm={latestCm} db={db} onSaved={onSaved} onCleared={onCleared} units={units} />,
    );
    return { onSaved, onCleared };
  }
  const cm = () => screen.getByLabelText('Target waist in centimetres');
  const loseWaist = () => screen.getByRole('radio', { name: 'Lose waist size' });

  test('offers only lose and maintain', async () => {
    await setupWaist();
    expect(screen.getAllByRole('radio').map((r) => r.props.accessibilityLabel)).toEqual(['Lose waist size', 'Maintain waist size']);
  });

  test('preview with a latest value', async () => {
    jest.useFakeTimers();
    await setupWaist();
    expect(screen.getByText('Your latest waist is 91.0 cm.')).toBeTruthy();
    await fireEvent.press(loseWaist());
    await fireEvent.changeText(cm(), '88');
    await act(async () => jest.advanceTimersByTime(300));
    expect(screen.getByText('3.0 cm to go from your latest waist of 91.0 cm.')).toBeTruthy();
  });

  test('preview without a latest value', async () => {
    jest.useFakeTimers();
    await setupWaist(null, null);
    expect(screen.getByText('No waist logged yet.')).toBeTruthy();
    await fireEvent.press(loseWaist());
    await fireEvent.changeText(cm(), '88');
    await act(async () => jest.advanceTimersByTime(300));
    expect(screen.getByText('Measure your waist to see how far you have to go.')).toBeTruthy();
  });

  test('range and number errors in cm', async () => {
    await setupWaist();
    await fireEvent.press(loseWaist());
    await fireEvent.changeText(cm(), '300');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a target between 30 and 250 cm.')).toBeTruthy();
    await fireEvent.changeText(cm(), 'x');
    expect(await screen.findByText('Enter a number, like 88.0.')).toBeTruthy();
    expect(await getWaistGoal(db)).toBeNull();
  });

  test('range error in inches', async () => {
    await setupWaist(null, 91, 'imperial');
    await fireEvent.press(loseWaist());
    await fireEvent.changeText(screen.getByLabelText('Target waist in inches'), '5');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a target between 11.9 and 98.4 in.')).toBeTruthy();
  });

  test('saves the waist goal', async () => {
    const { onSaved } = await setupWaist();
    await fireEvent.press(screen.getByRole('radio', { name: 'Maintain waist size' }));
    await fireEvent.changeText(cm(), '88');
    await fireEvent.press(save());
    expect(await getWaistGoal(db)).toEqual({ direction: 'maintain', targetCm: 88 });
    expect(await getGoal(db)).toBeNull();
    expect(onSaved).toHaveBeenCalledWith({ direction: 'maintain', targetCm: 88 }, true);
  });

  test('clears the waist goal', async () => {
    const goal: WaistGoal = { direction: 'lose', targetCm: 88 };
    await saveWaistGoal(db, goal);
    const { onCleared } = await setupWaist(goal);
    expect(cm().props.value).toBe('88.0');
    await fireEvent.press(screen.getByRole('button', { name: 'Clear goal' }));
    expect(await getWaistGoal(db)).toBeNull();
    expect(onCleared).toHaveBeenCalledWith(goal);
  });
});
