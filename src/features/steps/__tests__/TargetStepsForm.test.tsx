import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { migrateDbIfNeeded } from '@/db/migrations';
import { getTargets } from '@/db/settings';
import { createTestDb } from '@/db/test-db';
import { TargetStepsForm } from '../TargetStepsForm';

let db: SQLiteDatabase;

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
});
afterEach(() => {
  jest.restoreAllMocks();
});

async function setup(avg7: number | null = 8105) {
  const onSaved = jest.fn();
  await render(<TargetStepsForm target={10000} avg7={avg7} db={db} onSaved={onSaved} />);
  return { onSaved };
}

const input = () => screen.getByLabelText('Daily steps target');
const save = () => screen.getByRole('button', { name: 'Save' });

describe('TargetStepsForm', () => {
  test('prefills the target and quotes the 7-day average', async () => {
    await setup();
    expect(input().props.value).toBe('10000');
    expect(screen.getByText('Your 7-day average is 8,105 steps.')).toBeTruthy();
  });

  test('helper without a recent average', async () => {
    await setup(null);
    expect(screen.getByText('How many steps a day you aim for.')).toBeTruthy();
  });

  test('saves a valid new target, leading zeros accepted', async () => {
    const { onSaved } = await setup();
    await fireEvent.changeText(input(), '08000');
    await fireEvent.press(save());
    expect((await getTargets(db)).targetSteps).toBe(8000);
    expect(onSaved).toHaveBeenCalledWith(8000, true);
  });

  test('range error for 0 and over 100,000', async () => {
    const { onSaved } = await setup();
    await fireEvent.changeText(input(), '0');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter steps between 1 and 100,000.')).toBeTruthy();
    await fireEvent.changeText(input(), '100001');
    expect(screen.getByText('Enter steps between 1 and 100,000.')).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
    expect((await getTargets(db)).targetSteps).toBe(10000);
  });

  test('whole-number error for a decimal or a separator', async () => {
    await setup();
    await fireEvent.changeText(input(), '8000.5');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a whole number, like 10000.')).toBeTruthy();
    await fireEvent.changeText(input(), '10,000');
    expect(screen.getByText('Enter a whole number, like 10000.')).toBeTruthy();
  });

  test('empty disables Save', async () => {
    await setup();
    await fireEvent.changeText(input(), '');
    expect(save()).toBeDisabled();
  });

  test('same value closes without a write', async () => {
    const run = jest.spyOn(db, 'runAsync');
    const { onSaved } = await setup();
    await fireEvent.press(save());
    expect(onSaved).toHaveBeenCalledWith(10000, false);
    expect(run).not.toHaveBeenCalled();
  });

  test('write failure keeps the form open with an error', async () => {
    jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk'));
    const { onSaved } = await setup();
    await fireEvent.changeText(input(), '12000');
    await fireEvent.press(save());
    expect(await screen.findByText("Couldn't save your target. Try again.")).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
    expect(input().props.value).toBe('12000');
  });
});
