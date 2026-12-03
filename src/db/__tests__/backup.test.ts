import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import {
  applyBackup,
  backupFileName,
  BackupError,
  buildBackup,
  countByType,
  MAX_BACKUP_BYTES,
  parseBackup,
  previewImport,
  type Backup,
  type BackupMeasurement,
  type BackupErrorReason,
} from '../backup';
import { listAllMeasurements, upsertMeasurement } from '../measurements';
import { migrateDbIfNeeded } from '../migrations';
import {
  getBackupFolder,
  getSetting,
  saveGoal,
  saveTargetSteps,
  saveWaistGoal,
  setBackupFolder,
  setSetting,
} from '../settings';
import { createTestDb } from '../test-db';
import type { SQLiteDatabase } from 'expo-sqlite';

let db: SQLiteDatabase;

beforeEach(async () => {
  db = createTestDb();
  await migrateDbIfNeeded(db);
});

const NOW = new Date('2026-12-03T18:20:11.000Z');

async function seed(target: SQLiteDatabase) {
  await upsertMeasurement(target, 'weight', '2026-12-02', 82.4);
  await upsertMeasurement(target, 'weight', '2026-12-01', 82.9);
  await upsertMeasurement(target, 'waist', '2026-12-01', 90);
  await upsertMeasurement(target, 'steps', '2026-12-02', 8421);
  await setSetting(target, 'units', 'imperial');
  await setSetting(target, 'theme', 'dark');
  await setSetting(target, 'goal_direction', 'lose');
  await setSetting(target, 'target_weight_kg', '78');
  await setSetting(target, 'target_steps', '12000');
  await setSetting(target, 'target_waist_cm', '88');
  await setSetting(target, 'waist_goal_direction', 'maintain');
}

// Consecutive days from 2000-01-01, all valid weights.
const manyRows = (n: number): BackupMeasurement[] =>
  Array.from({ length: n }, (_, i) => ({
    type: 'weight' as const,
    date: new Date(Date.UTC(2000, 0, 1 + i)).toISOString().slice(0, 10),
    value: 80 + (i % 50) / 10,
  }));

const snapshot = async (target: SQLiteDatabase) => ({
  measurements: (await listAllMeasurements(target)).map((m) => [m.type, m.date, m.value]).sort(),
  settings: await target.getAllAsync('SELECT key, value FROM settings ORDER BY key'),
});

const file = (over: Record<string, unknown> = {}) =>
  JSON.stringify({ version: 1, exportedAt: NOW.toISOString(), measurements: [], settings: {}, ...over });

function reasonOf(text: string): BackupErrorReason {
  try {
    parseBackup(text);
  } catch (e) {
    expect(e).toBeInstanceOf(BackupError);
    return (e as BackupError).reason;
  }
  throw new Error('parseBackup did not throw');
}

describe('buildBackup', () => {
  test('exports measurements by type then date, whitelisted settings and exportedAt', async () => {
    await seed(db);
    await setBackupFolder(db, 'content://folder');
    const backup = await buildBackup(db, NOW);
    expect(backup.version).toBe(1);
    expect(backup.exportedAt).toBe('2026-12-03T18:20:11.000Z');
    expect(backup.measurements).toEqual([
      { type: 'steps', date: '2026-12-02', value: 8421 },
      { type: 'waist', date: '2026-12-01', value: 90 },
      { type: 'weight', date: '2026-12-01', value: 82.9 },
      { type: 'weight', date: '2026-12-02', value: 82.4 },
    ]);
    expect(backup.settings).toEqual({
      units: 'imperial',
      theme: 'dark',
      goal_direction: 'lose',
      target_weight_kg: '78',
      target_waist_cm: '88',
      waist_goal_direction: 'maintain',
      target_steps: '12000',
    });
    expect(JSON.stringify(backup)).not.toContain('content://folder');
  });

  test('empty database gives an empty backup', async () => {
    const backup = await buildBackup(db, NOW);
    expect(backup.measurements).toEqual([]);
    expect(backup.settings).toEqual({});
  });

  test('skips invalid stored settings and a half goal pair, so the export always imports', async () => {
    await setSetting(db, 'units', 'stone');
    await setSetting(db, 'target_waist_cm', '9999');
    await setSetting(db, 'goal_direction', 'lose');
    await setSetting(db, 'theme', 'light');
    const backup = await buildBackup(db, NOW);
    expect(backup.settings).toEqual({ theme: 'light' });
    expect(() => parseBackup(JSON.stringify(backup))).not.toThrow();
  });

  test('exports every number value the app itself writes', async () => {
    await saveGoal(db, { direction: 'lose', targetKg: 77.11 });
    await saveWaistGoal(db, { direction: 'maintain', targetCm: 85.5 });
    await saveTargetSteps(db, 8000);
    expect((await buildBackup(db, NOW)).settings).toEqual({
      goal_direction: 'lose',
      target_weight_kg: '77.11',
      target_waist_cm: '85.5',
      waist_goal_direction: 'maintain',
      target_steps: '8000',
    });
  });

  test('drops a waist direction that has no target, and keeps a target alone', async () => {
    await setSetting(db, 'waist_goal_direction', 'maintain');
    expect((await buildBackup(db, NOW)).settings).toEqual({});
    await setSetting(db, 'target_waist_cm', '85.5');
    await db.runAsync('DELETE FROM settings WHERE key = ?', ['waist_goal_direction']);
    const backup = await buildBackup(db, NOW);
    expect(backup.settings).toEqual({ target_waist_cm: '85.5' });
    expect(() => parseBackup(JSON.stringify(backup))).not.toThrow();
  });

  test('drops a waist direction whose target is invalid', async () => {
    await setSetting(db, 'waist_goal_direction', 'lose');
    await setSetting(db, 'target_waist_cm', '9999');
    expect((await buildBackup(db, NOW)).settings).toEqual({});
  });

  test('skips non-canonical stored number text', async () => {
    await setSetting(db, 'target_steps', ' 8000');
    await setSetting(db, 'target_waist_cm', '1e2');
    expect((await buildBackup(db, NOW)).settings).toEqual({});
  });

  test('skips a goal pair when one half is invalid', async () => {
    await setSetting(db, 'goal_direction', 'lose');
    await setSetting(db, 'target_weight_kg', '5');
    expect((await buildBackup(db, NOW)).settings).toEqual({});
  });

  test('skips an invalid stored measurement', async () => {
    await upsertMeasurement(db, 'weight', '2026-12-01', 80);
    await db.runAsync(
      'INSERT INTO measurements (type, date, value, created_at) VALUES (?, ?, ?, ?)',
      ['weight', '2026-12-02', 5, 'x']
    );
    expect((await buildBackup(db, NOW)).measurements).toEqual([{ type: 'weight', date: '2026-12-01', value: 80 }]);
  });
});

describe('round trip', () => {
  test('build, JSON, parse and apply into a fresh db equals the original', async () => {
    await seed(db);
    const parsed = parseBackup(JSON.stringify(await buildBackup(db, NOW)));
    const fresh = createTestDb();
    await migrateDbIfNeeded(fresh);
    await applyBackup(fresh, parsed);
    expect(await snapshot(fresh)).toEqual(await snapshot(db));
  });
});

describe('countByType / backupFileName', () => {
  test('counts per type, zero when absent', () => {
    const backup: Backup = {
      version: 1,
      exportedAt: NOW.toISOString(),
      measurements: [
        { type: 'weight', date: '2026-12-01', value: 80 },
        { type: 'weight', date: '2026-12-02', value: 80 },
        { type: 'steps', date: '2026-12-02', value: 1 },
      ],
      settings: {},
    };
    expect(countByType(backup)).toEqual({ weight: 2, waist: 0, steps: 1 });
  });

  test('file name', () => {
    expect(backupFileName('2026-12-03')).toBe('tracker-backup-2026-12-03.json');
  });
});

describe('parseBackup accepts', () => {
  test('empty measurements and empty settings', () => {
    expect(parseBackup(file())).toEqual({
      version: 1,
      exportedAt: NOW.toISOString(),
      measurements: [],
      settings: {},
    });
  });

  test('unknown extra keys are ignored and dropped', () => {
    const backup = parseBackup(
      file({
        extra: 1,
        measurements: [{ type: 'weight', date: '2026-12-01', value: 80, note: 'hi' }],
        settings: { theme: 'dark', fontSize: '9', backup_folder_uri: 'content://x' },
      })
    );
    expect(backup.measurements).toEqual([{ type: 'weight', date: '2026-12-01', value: 80 }]);
    expect(backup.settings).toEqual({ theme: 'dark' });
  });

  test('__proto__ and constructor keys do not pollute or leak', () => {
    const text =
      '{"version":1,"exportedAt":"2026-12-03T18:20:11.000Z","__proto__":{"polluted":true},' +
      '"measurements":[{"type":"weight","date":"2026-12-01","value":80,"__proto__":{"polluted":true}}],' +
      '"settings":{"__proto__":{"theme":"dark"},"constructor":{"x":1},"units":"metric"}}';
    const backup = parseBackup(text);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(backup.settings).toEqual({ units: 'metric' });
    expect(Object.keys(backup.settings)).toEqual(['units']);
    expect(Object.getPrototypeOf(backup.measurements[0])).toBe(Object.prototype);
    expect('polluted' in backup.measurements[0]).toBe(false);
  });

  test('a waist direction with its target, and a target alone, are accepted', () => {
    expect(parseBackup(file({ settings: { waist_goal_direction: 'maintain', target_waist_cm: '88' } })).settings).toEqual({
      waist_goal_direction: 'maintain',
      target_waist_cm: '88',
    });
    expect(parseBackup(file({ settings: { target_waist_cm: '88' } })).settings).toEqual({ target_waist_cm: '88' });
  });

  test('canonical number settings are accepted', () => {
    const backup = parseBackup(
      file({ settings: { goal_direction: 'lose', target_weight_kg: '82.5', target_waist_cm: '85.5', target_steps: '8000' } })
    );
    expect(backup.settings).toEqual({
      goal_direction: 'lose',
      target_weight_kg: '82.5',
      target_waist_cm: '85.5',
      target_steps: '8000',
    });
    expect(parseBackup(file({ settings: { goal_direction: 'gain', target_weight_kg: '78' } })).settings.target_weight_kg).toBe('78');
  });

  test('a theme only inherited through __proto__ is not read', () => {
    const backup = parseBackup(
      '{"version":1,"exportedAt":"2026-12-03T18:20:11.000Z","measurements":[],"settings":{"__proto__":{"theme":"dark"}}}'
    );
    expect(backup.settings).toEqual({});
  });
});

describe('parseBackup rejects', () => {
  test('too-big before parsing', () => {
    expect(reasonOf(' '.repeat(MAX_BACKUP_BYTES + 1))).toBe('too-big');
  });

  test.each([
    ['not-json', 'not json {'],
    ['not-json', ''],
    ['not-backup', '[]'],
    ['not-backup', 'null'],
    ['not-backup', '"text"'],
    ['not-backup', '{}'],
    ['not-backup', file({ version: '1' })],
    ['not-backup', file({ version: 1.5 })],
    ['not-backup', file({ version: 0 })],
    ['not-backup', file({ exportedAt: 5 })],
    ['not-backup', file({ exportedAt: 'yesterday' })],
    ['not-backup', file({ measurements: {} })],
    ['not-backup', file({ measurements: null })],
    ['not-backup', file({ settings: [] })],
    ['not-backup', file({ settings: 'x' })],
    ['newer-version', file({ version: 2 })],
    ['newer-version', file({ version: 2, measurements: 'whatever' })],
    ['invalid', file({ measurements: [{ type: 'height', date: '2026-12-01', value: 180 }] })],
    ['invalid', file({ measurements: [{ type: 'weight', date: '2026-02-30', value: 80 }] })],
    ['invalid', file({ measurements: [{ type: 'weight', date: '12/01/2026', value: 80 }] })],
    ['invalid', file({ measurements: [{ type: 'weight', date: '2026-12-01', value: 19.9 }] })],
    ['invalid', file({ measurements: [{ type: 'weight', date: '2026-12-01', value: 400.1 }] })],
    ['invalid', file({ measurements: [{ type: 'waist', date: '2026-12-01', value: 29 }] })],
    ['invalid', file({ measurements: [{ type: 'steps', date: '2026-12-01', value: 100001 }] })],
    ['invalid', file({ measurements: [{ type: 'steps', date: '2026-12-01', value: 10.5 }] })],
    ['invalid', file({ measurements: [{ type: 'steps', date: '2026-12-01', value: -1 }] })],
    ['invalid', file({ measurements: [{ type: 'weight', date: '2026-12-01', value: '80' }] })],
    ['invalid', file({ measurements: [{ type: 'weight', date: '2026-12-01' }] })],
    ['invalid', file({ measurements: [{ type: '__proto__', date: '2026-12-01', value: 80 }] })],
    ['invalid', file({ measurements: [null] })],
    ['invalid', file({ measurements: [5] })],
    [
      'invalid',
      file({
        measurements: [
          { type: 'weight', date: '2026-12-01', value: 80 },
          { type: 'weight', date: '2026-12-01', value: 81 },
        ],
      }),
    ],
    ['invalid', file({ settings: { units: 5 } })],
    ['invalid', file({ settings: { units: 'stone' } })],
    ['invalid', file({ settings: { theme: 'blue' } })],
    ['invalid', file({ settings: { goal_direction: 'lose' } })],
    ['invalid', file({ settings: { target_weight_kg: '78' } })],
    ['invalid', file({ settings: { goal_direction: 'up', target_weight_kg: '78' } })],
    ['invalid', file({ settings: { goal_direction: 'lose', target_weight_kg: '19' } })],
    ['invalid', file({ settings: { goal_direction: 'lose', target_weight_kg: 'abc' } })],
    ['invalid', file({ settings: { waist_goal_direction: 'lose' } })],
    ['invalid', file({ settings: { waist_goal_direction: 'gain', target_waist_cm: '88' } })],
    ['invalid', file({ settings: { waist_goal_direction: 5, target_waist_cm: '88' } })],
    ['invalid', file({ settings: { target_waist_cm: '29' } })],
    ['invalid', file({ settings: { target_waist_cm: '251' } })],
    ['invalid', file({ settings: { target_steps: '0' } })],
    ['invalid', file({ settings: { target_steps: '100001' } })],
    ['invalid', file({ settings: { target_steps: '10.5' } })],
    ['invalid', file({ settings: { target_steps: 10000 } })],
    ['invalid', file({ settings: { goal_direction: 'lose', target_weight_kg: ' 78' } })],
    ['invalid', file({ settings: { goal_direction: 'lose', target_weight_kg: '0x4E' } })],
    ['invalid', file({ settings: { goal_direction: 'lose', target_weight_kg: '1e2' } })],
    ['invalid', file({ settings: { goal_direction: 'lose', target_weight_kg: '78\n' } })],
    ['invalid', file({ settings: { goal_direction: 'lose', target_weight_kg: ' '.repeat(1000) + '78' } })],
    ['invalid', file({ settings: { target_waist_cm: ' 85' } })],
    ['invalid', file({ settings: { target_steps: '1e3' } })],
  ] as const)('%s: %s', (reason, text) => {
    expect(reasonOf(text)).toBe(reason);
  });
});

describe('previewImport', () => {
  test('counts per type and replaced vs new entries', async () => {
    await seed(db);
    const backup = parseBackup(
      file({
        measurements: [
          { type: 'weight', date: '2026-12-02', value: 70 }, // exists
          { type: 'weight', date: '2026-12-03', value: 71 }, // new
          { type: 'waist', date: '2026-12-02', value: 91 }, // same date, other type: new
          { type: 'steps', date: '2026-12-02', value: 1 }, // exists
        ],
      })
    );
    expect(await previewImport(db, backup)).toEqual({
      exportedAt: NOW.toISOString(),
      counts: { weight: 2, waist: 1, steps: 1 },
      replaced: 2,
    });
  });

  test('does not write', async () => {
    await seed(db);
    const before = await snapshot(db);
    await previewImport(db, parseBackup(file({ measurements: [{ type: 'weight', date: '2026-12-02', value: 70 }] })));
    expect(await snapshot(db)).toEqual(before);
  });
});

describe('applyBackup', () => {
  test('merges: file wins on the same day, other phone entries stay', async () => {
    await seed(db);
    await applyBackup(
      db,
      parseBackup(
        file({
          measurements: [
            { type: 'weight', date: '2026-12-02', value: 70 },
            { type: 'weight', date: '2026-12-09', value: 71 },
          ],
        })
      )
    );
    const rows = await listAllMeasurements(db);
    const get = (type: string, date: string) => rows.find((m) => m.type === type && m.date === date)?.value;
    expect(get('weight', '2026-12-02')).toBe(70);
    expect(get('weight', '2026-12-09')).toBe(71);
    expect(get('weight', '2026-12-01')).toBe(82.9);
    expect(get('steps', '2026-12-02')).toBe(8421);
    expect(rows).toHaveLength(5);
  });

  test('overwrites settings from the file and deletes whitelisted keys missing from it', async () => {
    await seed(db);
    await applyBackup(db, parseBackup(file({ settings: { theme: 'light', target_waist_cm: '85' } })));
    expect(await getSetting(db, 'theme')).toBe('light');
    expect(await getSetting(db, 'target_waist_cm')).toBe('85');
    expect(await getSetting(db, 'waist_goal_direction')).toBeNull();
    expect(await getSetting(db, 'units')).toBeNull();
    expect(await getSetting(db, 'goal_direction')).toBeNull();
    expect(await getSetting(db, 'target_weight_kg')).toBeNull();
    expect(await getSetting(db, 'target_steps')).toBeNull();
  });

  test('never touches backup_folder_uri', async () => {
    await setBackupFolder(db, 'content://folder');
    await applyBackup(db, parseBackup(file({ settings: { theme: 'dark' } })));
    expect(await getBackupFolder(db)).toBe('content://folder');
  });

  test('an invalid row is rejected before any SQL and nothing changes', async () => {
    await seed(db);
    const before = await snapshot(db);
    const bad: Backup = {
      version: 1,
      exportedAt: NOW.toISOString(),
      measurements: [
        { type: 'weight', date: '2026-12-02', value: 70 },
        { type: 'weight', date: '2026-12-10', value: 9999 },
      ],
      settings: { theme: 'light' },
    };
    await expect(applyBackup(db, bad)).rejects.toThrow(RangeError);
    expect(await snapshot(db)).toEqual(before);
  });

  test('a write failure after earlier chunks were written rolls everything back', async () => {
    await seed(db);
    const before = await snapshot(db);
    const backup: Backup = { version: 1, exportedAt: NOW.toISOString(), measurements: manyRows(450), settings: { theme: 'light' } };
    const real = db.runAsync.bind(db);
    let calls = 0;
    const spy = jest.spyOn(db, 'runAsync').mockImplementation(((...args: Parameters<typeof real>) => {
      calls += 1;
      if (calls === 3) return Promise.reject(new Error('disk full'));
      return real(...args);
    }) as typeof db.runAsync);
    await expect(applyBackup(db, backup)).rejects.toThrow('disk full');
    expect(calls).toBe(3);
    spy.mockRestore();
    expect(await snapshot(db)).toEqual(before);
  });

  test('several thousand rows import in chunks, replacing existing days', async () => {
    await upsertMeasurement(db, 'weight', '2000-01-01', 99);
    const rows = manyRows(3000);
    await applyBackup(db, { version: 1, exportedAt: NOW.toISOString(), measurements: rows, settings: {} });
    const stored = await listAllMeasurements(db);
    expect(stored).toHaveLength(3000);
    expect(stored.find((m) => m.date === '2000-01-01')?.value).toBe(80);
    expect(stored.find((m) => m.date === rows[2999].date)?.value).toBe(rows[2999].value);
  });
});

describe('backup folder setting', () => {
  test('null until set, then returns the uri', async () => {
    expect(await getBackupFolder(db)).toBeNull();
    await setBackupFolder(db, 'content://folder');
    expect(await getBackupFolder(db)).toBe('content://folder');
  });
});
