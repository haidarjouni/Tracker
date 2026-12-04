import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { Activity, createElement, type FC, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { listAllMeasurements, upsertMeasurement, type Measurement, type MetricType } from '@/db/measurements';
import { migrateDbIfNeeded } from '@/db/migrations';
import { createTestDb } from '@/db/test-db';
import { useHistoryDeletes } from '../useHistoryDeletes';

type Entries = Record<MetricType, Measurement[]>;
type Snack = { text: string; action?: { onPress: () => unknown } };

let db: SQLiteDatabase;

async function read(): Promise<Entries> {
  const entries: Entries = { weight: [], waist: [], steps: [] };
  for (const row of await listAllMeasurements(db)) entries[row.type].push(row);
  return entries;
}

// Mirrors TrackerDataProvider: reload re-reads and hands new entries in; a failed reload keeps the old ones.
async function setup(target: SQLiteDatabase = db, collapseMs = 0, wrapper?: ({ children }: { children: ReactNode }) => ReactNode) {
  const snacks: Snack[] = [];
  let failReload = false;
  const reload = async () => {
    if (failReload) return;
    const next = await read();
    await hook.rerender({ entries: next });
  };
  const hook = await renderHook(
    ({ entries }: { entries: Entries }) =>
      useHistoryDeletes({
        db: target,
        entries,
        reload,
        units: 'metric',
        today: '2026-12-03',
        showSnack: (text, action) => snacks.push({ text, action }),
        collapseMs,
      }),
    { initialProps: { entries: await read() }, wrapper },
  );
  return { hook, snacks, reload, failReloads: (fail = true) => (failReload = fail) };
}

const ids = (entries: Entries) => [...entries.weight, ...entries.waist, ...entries.steps].map((e) => e.id);

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
  await upsertMeasurement(db, 'weight', '2026-11-30', 82.4);
  await upsertMeasurement(db, 'weight', '2026-12-01', 82.0);
});

describe('useHistoryDeletes', () => {
  test('swipe delete: writes, collapses, drops the row and offers Undo', async () => {
    const { hook, snacks } = await setup();
    const row = hook.result.current.visible.weight[0];
    let ok = false;
    await act(async () => {
      ok = await hook.result.current.remove(row, 'swipe');
    });
    expect(ok).toBe(true);
    expect(ids(await read())).not.toContain(row.id);
    expect(ids(hook.result.current.visible)).not.toContain(row.id);
    expect(hook.result.current.leaving.size).toBe(0);
    expect(snacks[0].text).toMatch(/^Weight deleted: 82\.4 kg for /);
  });

  test('a row that is collapsing stays listed through another reload, out of the count', async () => {
    jest.useFakeTimers();
    const { hook, reload } = await setup(db, 400);
    const row = hook.result.current.visible.weight[0];
    let done!: Promise<boolean>;
    await act(async () => {
      done = hook.result.current.remove(row, 'action');
    });
    // Another row's delete reloads while this one still collapses: the data no longer has it.
    await act(async () => {
      await reload();
    });
    expect(ids(hook.result.current.visible)).toContain(row.id);
    expect(ids(hook.result.current.remaining)).not.toContain(row.id);
    await act(async () => {
      jest.advanceTimersByTime(400);
      await done;
    });
    expect(ids(hook.result.current.visible)).not.toContain(row.id);
    jest.useRealTimers();
  });

  test('a failed reload after the delete keeps the row out of the list', async () => {
    const { hook, failReloads } = await setup();
    failReloads();
    const row = hook.result.current.visible.weight[0];
    await act(async () => {
      await hook.result.current.remove(row, 'swipe');
    });
    expect(ids(hook.result.current.visible)).not.toContain(row.id);
    expect(ids(hook.result.current.remaining)).not.toContain(row.id);
  });

  test('Undo restores the row and flags it as restored', async () => {
    const { hook, snacks } = await setup();
    const row = hook.result.current.visible.weight[1];
    await act(async () => {
      await hook.result.current.remove(row, 'swipe');
    });
    await act(async () => {
      await snacks[0].action?.onPress();
    });
    const back = hook.result.current.visible.weight.find((e) => e.date === row.date);
    expect(back?.value).toBe(82.0);
    expect(hook.result.current.restored.has(`weight:${row.date}`)).toBe(true);
  });

  test('hiding the tab (React Activity) leaves no restored flag behind', async () => {
    let mode: 'visible' | 'hidden' = 'visible';
    const { hook, snacks } = await setup(db, 0, ({ children }) => createElement(Activity as FC<{ mode: 'visible' | 'hidden'; children?: ReactNode }>, { mode }, children));
    const row = hook.result.current.visible.weight[1];
    await act(async () => {
      await hook.result.current.remove(row, 'swipe');
    });
    await act(async () => {
      await snacks[0].action?.onPress();
    });
    expect(hook.result.current.restored.size).toBe(1);
    mode = 'hidden';
    await act(async () => {
      await hook.rerender({ entries: hook.result.current.remaining });
    });
    mode = 'visible';
    await act(async () => {
      await hook.rerender({ entries: hook.result.current.remaining });
    });
    expect(hook.result.current.restored.size).toBe(0);
  });

  test('a failed delete write reopens the row and says so', async () => {
    const broken = { ...db, runAsync: () => Promise.reject(new Error('disk')) } as unknown as SQLiteDatabase;
    const { hook, snacks } = await setup(broken);
    const row = hook.result.current.visible.weight[0];
    let ok = true;
    await act(async () => {
      ok = await hook.result.current.remove(row, 'swipe');
    });
    expect(ok).toBe(false);
    expect(hook.result.current.leaving.size).toBe(0);
    expect(ids(hook.result.current.visible)).toContain(row.id);
    expect(snacks.map((s) => s.text)).toEqual(["Couldn't delete this entry. Try again."]);
  });

  test('the sheet path does not write again', async () => {
    const run = jest.spyOn(db, 'runAsync');
    const { hook } = await setup();
    const row = hook.result.current.visible.weight[0];
    await act(async () => {
      await hook.result.current.remove(row, 'sheet');
    });
    expect(run).not.toHaveBeenCalled();
  });

  test('a new row that reuses a hidden id shows once a load has it', async () => {
    const { hook, failReloads, reload } = await setup();
    failReloads();
    const highest = hook.result.current.visible.weight[1];
    await act(async () => {
      await hook.result.current.remove(highest, 'swipe');
    });
    // Different created_at (millisecond timestamps), same reused id.
    await new Promise((r) => setTimeout(r, 5));
    await upsertMeasurement(db, 'weight', '2026-12-02', 81.5);
    failReloads(false);
    await act(async () => {
      await reload();
    });
    const fresh = hook.result.current.visible.weight.find((e) => e.date === '2026-12-02');
    expect(fresh?.id).toBe(highest.id);
    expect(ids(hook.result.current.remaining)).toContain(highest.id);
  });

  test('Undo inside the collapse window keeps the row, with no late hide', async () => {
    jest.useFakeTimers();
    const { hook, snacks } = await setup(db, 400);
    const row = hook.result.current.visible.weight[1];
    let done!: Promise<boolean>;
    await act(async () => {
      done = hook.result.current.remove(row, 'swipe');
    });
    await act(async () => {
      await snacks[0].action?.onPress();
    });
    await act(async () => {
      jest.advanceTimersByTime(400);
      await done;
    });
    const rows = hook.result.current.visible.weight.filter((e) => e.date === row.date);
    expect(rows).toHaveLength(1);
    expect(hook.result.current.remaining.weight.filter((e) => e.date === row.date)).toHaveLength(1);
    expect(hook.result.current.leaving.size).toBe(0);
    jest.useRealTimers();
  });

  test('Undo of the highest-id row (same id restored) lists it exactly once', async () => {
    const { hook, snacks } = await setup();
    const row = hook.result.current.visible.weight[1];
    await act(async () => {
      await hook.result.current.remove(row, 'swipe');
    });
    await act(async () => {
      await snacks[0].action?.onPress();
    });
    const rows = hook.result.current.visible.weight.filter((e) => e.date === row.date);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(row.id);
  });
});
