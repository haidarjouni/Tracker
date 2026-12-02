import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { listMeasurements, upsertMeasurement, type Measurement } from '@/db/measurements';
import { migrateDbIfNeeded } from '@/db/migrations';
import { createTestDb } from '@/db/test-db';
import { LogForm } from '../LogForm';

const TODAY = '2026-12-01';
let db: SQLiteDatabase;

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
});

async function setup(mode: 'new' | 'edit', seed: [string, number][] = [], units: 'metric' | 'imperial' = 'metric') {
  for (const [date, kg] of seed) await upsertMeasurement(db, 'weight', date, kg);
  const entries = await listMeasurements(db, 'weight');
  const onSaved = jest.fn();
  const onDeleted = jest.fn();
  await render(<LogForm mode={mode} today={TODAY} entries={entries} db={db} onSaved={onSaved} onDeleted={onDeleted} units={units} />);
  return { onSaved, onDeleted, entries };
}

const input = () => screen.getByLabelText('Weight in kilograms');
const save = () => screen.getByRole('button', { name: 'Save' });
const rows = async () => (await listMeasurements(db, 'weight')).map((r) => [r.date, r.value]);

describe('LogForm', () => {
  test('new mode placeholder and helper', async () => {
    await setup('new', [['2026-11-30', 82.6]]);
    expect(input().props.placeholder).toBe('82.6');
    expect(screen.getByText('Last: 82.6 kg, yesterday')).toBeTruthy();
    expect(save()).toBeDisabled();
  });

  test('first ever weight', async () => {
    await setup('new');
    expect(input().props.placeholder).toBe('0.0');
    expect(screen.getByText('Weight in kg')).toBeTruthy();
  });

  test('out of range', async () => {
    await setup('new');
    await fireEvent.changeText(input(), '500');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a weight between 20 and 400 kg.')).toBeTruthy();
    expect(await rows()).toEqual([]);
    await fireEvent.changeText(input(), '82');
    expect(screen.queryByText('Enter a weight between 20 and 400 kg.')).toBeNull();
  });

  test('not a number', async () => {
    await setup('new');
    await fireEvent.changeText(input(), 'abc');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a number, like 82.4.')).toBeTruthy();
  });

  test('conflict notice', async () => {
    await setup('new', [[TODAY, 82.6]]);
    expect(screen.getByText('You already logged 82.6 kg for this day. Saving replaces it.')).toBeTruthy();
  });

  test('save today', async () => {
    const { onSaved } = await setup('new');
    await fireEvent.changeText(input(), '82,4');
    await fireEvent.press(save());
    expect(await rows()).toEqual([[TODAY, 82.4]]);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ op: 'upsert', snackbar: null }), 82.4, TODAY);
  });

  test('save yesterday', async () => {
    const { onSaved } = await setup('new');
    await fireEvent.changeText(input(), '82.4');
    await fireEvent.press(screen.getByText('Yesterday'));
    await fireEvent.press(save());
    expect(await rows()).toEqual([['2026-11-30', 82.4]]);
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ snackbar: 'Weight saved: 82.4 kg for yesterday' }),
      82.4,
      '2026-11-30',
    );
  });

  test('edit moves the entry', async () => {
    const { onSaved } = await setup('edit', [[TODAY, 82.4]]);
    expect(input().props.value).toBe('82.4');
    await fireEvent.press(screen.getByText('Yesterday'));
    await fireEvent.press(save());
    expect(await rows()).toEqual([['2026-11-30', 82.4]]);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ op: 'move' }), 82.4, '2026-11-30');
  });

  test('delete asks first', async () => {
    const { onDeleted, entries } = await setup('edit', [[TODAY, 82.4]]);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete this weight entry' }));
    expect(screen.getByText('Delete this entry?')).toBeTruthy();
    expect(screen.getByText("Weight 82.4 kg for today will be removed. This can't be undone.")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(await rows()).toEqual([]);
    expect(onDeleted).toHaveBeenCalledWith(entries[0] as Measurement);
  });

  test('second Save press while writing is ignored', async () => {
    const real = db.runAsync.bind(db);
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => (release = r));
    const runSpy = jest.spyOn(db, 'runAsync').mockImplementation((async (...args: Parameters<typeof real>) => {
      await gate;
      return real(...args);
    }) as typeof db.runAsync);
    const { onSaved } = await setup('new');
    await fireEvent.changeText(input(), '82.4');
    const button = save();
    // A press resolves only after its write, so each press's own act is let finish (one macrotask) before the next.
    const tick = () => new Promise((r) => setImmediate(r));
    const first = fireEvent.press(button);
    await tick();
    const second = fireEvent.press(button);
    await tick();
    await act(async () => {
      release();
      await Promise.all([first, second]);
    });
    expect(runSpy).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  describe('imperial', () => {
    const lb = () => screen.getByLabelText('Weight in pounds');

    test('copy and range in lb', async () => {
      await setup('new', [['2026-11-30', 82.6]], 'imperial');
      expect(screen.getByText('Last: 182.1 lb, yesterday')).toBeTruthy();
      await fireEvent.changeText(lb(), '900');
      await fireEvent.press(save());
      expect(await screen.findByText('Enter a weight between 44.1 and 881.8 lb.')).toBeTruthy();
      await fireEvent.changeText(lb(), 'abc');
      expect(await screen.findByText('Enter a number, like 181.7.')).toBeTruthy();
    });

    test('180.0 lb is stored unrounded so it reads back as 180.0 lb', async () => {
      const { onSaved } = await setup('new', [], 'imperial');
      await fireEvent.changeText(lb(), '180.0');
      await fireEvent.press(save());
      expect(await rows()).toEqual([[TODAY, 180 * 0.45359237]]);
      expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ announcement: 'Weight saved: 180.0 pounds for today.' }), 180 * 0.45359237, TODAY);
    });

    test('an untouched edit keeps the stored kg', async () => {
      await setup('edit', [[TODAY, 80]], 'imperial');
      expect(lb().props.value).toBe('176.4');
      await fireEvent.press(save());
      expect(await rows()).toEqual([[TODAY, 80]]);
    });
  });
});
