import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { listMeasurements, upsertMeasurement, type Measurement, type MetricType } from '@/db/measurements';
import { migrateDbIfNeeded } from '@/db/migrations';
import { createTestDb } from '@/db/test-db';
import { LogForm } from '../LogForm';

const TODAY = '2026-12-01';
let db: SQLiteDatabase;

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
});

type Seed = [string, number] | [MetricType, string, number];

async function setup(
  mode: 'new' | 'edit',
  seed: Seed[] = [],
  units: 'metric' | 'imperial' = 'metric',
  { type = 'weight', editDate }: { type?: MetricType; editDate?: string } = {},
) {
  for (const s of seed) {
    const [t, date, value] = s.length === 2 ? (['weight', ...s] as const) : s;
    await upsertMeasurement(db, t, date, value);
  }
  const entries = {
    weight: await listMeasurements(db, 'weight'),
    waist: await listMeasurements(db, 'waist'),
    steps: await listMeasurements(db, 'steps'),
  };
  const onSaved = jest.fn();
  const onDeleted = jest.fn();
  await render(
    <LogForm
      mode={mode}
      type={type}
      editDate={editDate ?? (mode === 'edit' ? TODAY : undefined)}
      today={TODAY}
      entries={entries}
      db={db}
      onSaved={onSaved}
      onDeleted={onDeleted}
      units={units}
    />,
  );
  return { onSaved, onDeleted, entries: entries[type] };
}

const input = () => screen.getByLabelText('Weight in kilograms');
const save = () => screen.getByRole('button', { name: 'Save' });
const rows = async (type: MetricType = 'weight') => (await listMeasurements(db, type)).map((r) => [r.date, r.value]);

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
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ op: 'upsert', snackbar: null }), {
      type: 'weight',
      date: TODAY,
      value: 82.4,
    });
  });

  test('save yesterday', async () => {
    const { onSaved } = await setup('new');
    await fireEvent.changeText(input(), '82.4');
    await fireEvent.press(screen.getByText('Yesterday'));
    await fireEvent.press(save());
    expect(await rows()).toEqual([['2026-11-30', 82.4]]);
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ snackbar: 'Weight saved: 82.4 kg for yesterday' }),
      { type: 'weight', date: '2026-11-30', value: 82.4 },
    );
  });

  test('edit moves the entry', async () => {
    const { onSaved } = await setup('edit', [[TODAY, 82.4]]);
    expect(input().props.value).toBe('82.4');
    await fireEvent.press(screen.getByText('Yesterday'));
    await fireEvent.press(save());
    expect(await rows()).toEqual([['2026-11-30', 82.4]]);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ op: 'move' }), {
      type: 'weight',
      date: '2026-11-30',
      value: 82.4,
    });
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

  test('switching type clears the value and keeps the date', async () => {
    await setup('new', [['waist', '2026-11-30', 91]]);
    await fireEvent.changeText(input(), '500');
    await fireEvent.press(screen.getByText('Yesterday'));
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a weight between 20 and 400 kg.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    const waist = screen.getByLabelText('Waist in centimetres');
    expect(waist.props.value).toBe('');
    expect(screen.queryByText('Enter a weight between 20 and 400 kg.')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: true })).toBeTruthy();
    expect(screen.getByText('You already logged 91.0 cm for this day. Saving replaces it.')).toBeTruthy();
  });

  test('steps rejects a decimal and saves whole numbers', async () => {
    const { onSaved } = await setup('new', [], 'metric', { type: 'steps' });
    const steps = screen.getByLabelText('Step count');
    expect(steps.props.keyboardType).toBe('number-pad');
    expect(steps.props.accessibilityHint).toBe('Steps for the day');
    await fireEvent.changeText(steps, '8000.5');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a whole number, like 8000.')).toBeTruthy();
    expect(await rows('steps')).toEqual([]);
    await fireEvent.changeText(steps, '200000');
    expect(await screen.findByText('Enter steps between 0 and 100,000.')).toBeTruthy();
    await fireEvent.changeText(steps, '8000');
    await fireEvent.press(save());
    expect(await rows('steps')).toEqual([[TODAY, 8000]]);
    expect(onSaved).toHaveBeenCalledWith(expect.anything(), { type: 'steps', date: TODAY, value: 8000 });
  });

  test('waist out of range in cm', async () => {
    await setup('new', [], 'metric', { type: 'waist' });
    expect(screen.getByText('Waist in cm')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Waist in centimetres'), '20');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a waist between 30 and 250 cm.')).toBeTruthy();
  });

  test('waist out of range in in', async () => {
    await setup('new', [], 'imperial', { type: 'waist' });
    expect(screen.getByText('Waist in inches')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Waist in inches'), '100');
    await fireEvent.press(save());
    expect(await screen.findByText('Enter a waist between 11.9 and 98.4 in.')).toBeTruthy();
  });

  test('editing a past-day waist entry preselects its date and saves to it', async () => {
    const { onSaved } = await setup('edit', [['waist', '2026-11-23', 91]], 'metric', {
      type: 'waist',
      editDate: '2026-11-23',
    });
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.getByRole('radio', { name: /^Other date, Monday/, checked: true })).toBeTruthy();
    const waist = screen.getByLabelText('Waist in centimetres');
    expect(waist.props.value).toBe('91.0');
    await fireEvent.changeText(waist, '90.5');
    await fireEvent.press(save());
    expect(await rows('waist')).toEqual([['2026-11-23', 90.5]]);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ op: 'upsert' }), {
      type: 'waist',
      date: '2026-11-23',
      value: 90.5,
    });
  });

  test('edit with no entry on editDate keeps that date', async () => {
    await setup('edit', [], 'metric', { type: 'waist', editDate: '2026-11-23' });
    expect(screen.getByRole('radio', { name: /^Other date, Monday/, checked: true })).toBeTruthy();
  });

  test('editing yesterday preselects Yesterday', async () => {
    await setup('edit', [['steps', '2026-11-30', 6240]], 'metric', { type: 'steps', editDate: '2026-11-30' });
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: true })).toBeTruthy();
    expect(screen.getByLabelText('Step count').props.value).toBe('6240');
    expect(screen.getByRole('button', { name: 'Delete this steps entry' })).toBeTruthy();
  });

  test('moving a past entry to today', async () => {
    const { onSaved } = await setup('edit', [['waist', '2026-11-23', 91]], 'metric', {
      type: 'waist',
      editDate: '2026-11-23',
    });
    await fireEvent.press(screen.getByText('Today'));
    await fireEvent.press(save());
    expect(await rows('waist')).toEqual([[TODAY, 91]]);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ op: 'move' }), {
      type: 'waist',
      date: TODAY,
      value: 91,
    });
  });

  test('conflict notice per type', async () => {
    await setup('new', [
      ['waist', TODAY, 91],
      ['steps', TODAY, 6240],
    ]);
    expect(screen.queryByText(/You already logged/)).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    expect(screen.getByText('You already logged 91.0 cm for this day. Saving replaces it.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Steps' }));
    expect(screen.getByText('You already logged 6,240 steps for this day. Saving replaces it.')).toBeTruthy();
  });

  test('delete body for steps has no unit', async () => {
    await setup('edit', [['steps', TODAY, 6240]], 'metric', { type: 'steps' });
    await fireEvent.press(screen.getByRole('button', { name: 'Delete this steps entry' }));
    expect(screen.getByText("Steps 6,240 for today will be removed. This can't be undone.")).toBeTruthy();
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
      expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ announcement: 'Weight saved: 180.0 pounds for today.' }), {
        type: 'weight',
        date: TODAY,
        value: 180 * 0.45359237,
      });
    });

    test('an untouched edit keeps the stored kg', async () => {
      await setup('edit', [[TODAY, 80]], 'imperial');
      expect(lb().props.value).toBe('176.4');
      await fireEvent.press(save());
      expect(await rows()).toEqual([[TODAY, 80]]);
    });
  });
});
