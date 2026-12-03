import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { BackupError, MAX_BACKUP_BYTES } from '@/db/backup';
import { folderName, FolderLostError, pickBackupText, pickFolder, writeBackup } from '../files';

// The native module is not available in Jest, so expo-file-system is replaced by small fakes.
const mockFs = {
  exists: true,
  items: [] as unknown[],
  createFile: jest.fn(),
  pickDirectory: jest.fn<() => Promise<unknown>>(),
  pickFile: jest.fn<() => Promise<unknown>>(),
};

jest.mock('expo-file-system', () => {
  class File {
    name = '';
    size = 0;
    delete = jest.fn();
    write = jest.fn(async () => {});
    open = jest.fn();
    text = jest.fn(async () => '');
    static pickFileAsync = (...args: unknown[]) => (mockFs.pickFile as (...a: unknown[]) => unknown)(...args);
  }
  class Directory {
    static pickDirectoryAsync = () => mockFs.pickDirectory();
    get exists() {
      return mockFs.exists;
    }
    list() {
      return mockFs.items;
    }
    createFile(name: string, mime: string) {
      return mockFs.createFile(name, mime);
    }
  }
  return { File, Directory, FileMode: { ReadOnly: 'r' } };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { File } = require('expo-file-system') as { File: new () => Record<string, any> };

// open() gives a handle whose readBytes(n) returns at most n bytes of `content`, like the real one.
const fakeFile = (name: string, content: string | Uint8Array = '{}') => {
  const f = new File();
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
  const handle = { readBytes: jest.fn(async (n: number) => bytes.slice(0, n)), close: jest.fn() };
  Object.assign(f, { name, handle });
  f.open.mockReturnValue(handle);
  return f;
};

beforeEach(() => {
  mockFs.exists = true;
  mockFs.items = [];
  mockFs.createFile = jest.fn();
  mockFs.pickDirectory = jest.fn();
  mockFs.pickFile = jest.fn();
});

describe('folderName', () => {
  test.each([
    ['content://x/tree/primary%3ADownload', 'primary:Download', 'Download'],
    ['content://x', 'Download', 'Download'],
    ['content://x', 'a/b/Backups', 'Backups'],
    ['content://x', 'primary:', 'Folder set'],
    ['content://x', '', 'Folder set'],
  ])('%s + %s -> %s', (uri, name, expected) => {
    expect(folderName(uri, name)).toBe(expected);
  });

  test('derives from the uri when no name is given', () => {
    expect(folderName('content://com.android.externalstorage.documents/tree/primary%3ADocuments%2FTracker')).toBe(
      'Tracker'
    );
  });

  test('empty uri and name', () => {
    expect(folderName('')).toBe('Folder set');
  });
});

describe('pickFolder', () => {
  test('returns uri and display name', async () => {
    mockFs.pickDirectory.mockResolvedValue({ uri: 'content://tree', name: 'primary:Download' });
    expect(await pickFolder()).toEqual({ uri: 'content://tree', name: 'Download' });
  });

  test('null when the picker throws (cancel)', async () => {
    mockFs.pickDirectory.mockRejectedValue(new Error('cancelled'));
    expect(await pickFolder()).toBeNull();
  });
});

describe('writeBackup', () => {
  test('creates the file as application/json and writes the text', async () => {
    const created = fakeFile('x.json');
    mockFs.createFile = jest.fn(() => created);
    await writeBackup('content://tree', 'tracker-backup-2026-12-03.json', '{"a":1}');
    expect(mockFs.createFile).toHaveBeenCalledWith('tracker-backup-2026-12-03.json', 'application/json');
    expect(created.write).toHaveBeenCalledWith('{"a":1}');
  });

  test('deletes only the same-name file, and before creating the new one', async () => {
    const order: string[] = [];
    const same = fakeFile('tracker-backup-2026-12-03.json');
    same.delete.mockImplementation(() => order.push('delete'));
    const older = fakeFile('tracker-backup-2026-12-02.json');
    mockFs.items = [older, same];
    mockFs.createFile = jest.fn(() => {
      order.push('create');
      return fakeFile('new');
    });
    await writeBackup('content://tree', 'tracker-backup-2026-12-03.json', '{}');
    expect(same.delete).toHaveBeenCalledTimes(1);
    expect(older.delete).not.toHaveBeenCalled();
    expect(order).toEqual(['delete', 'create']);
  });

  test('matches a same-day file whose name is an encoded provider path', async () => {
    const same = fakeFile('primary%3ADownload%2Ftracker-backup-2026-12-03.json');
    mockFs.items = [same];
    mockFs.createFile = jest.fn(() => fakeFile('new'));
    await writeBackup('content://tree', 'tracker-backup-2026-12-03.json', '{}');
    expect(same.delete).toHaveBeenCalledTimes(1);
  });

  test('FolderLostError when the folder is gone, nothing written', async () => {
    mockFs.exists = false;
    await expect(writeBackup('content://tree', 'f.json', '{}')).rejects.toBeInstanceOf(FolderLostError);
    expect(mockFs.createFile).not.toHaveBeenCalled();
  });

  test('a write failure is rethrown as-is', async () => {
    const created = fakeFile('x.json');
    const boom = new Error('disk full');
    created.write.mockRejectedValue(boom);
    mockFs.createFile = jest.fn(() => created);
    await expect(writeBackup('content://tree', 'f.json', '{}')).rejects.toBe(boom);
  });
});

describe('pickBackupText', () => {
  test('returns the file text, reading read-only and closing the handle', async () => {
    const f = fakeFile('b.json', '{"v":1,"n":"é"}');
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    expect(await pickBackupText()).toBe('{"v":1,"n":"é"}');
    expect(f.open).toHaveBeenCalledWith('r');
    expect(f.handle.readBytes).toHaveBeenCalledWith(MAX_BACKUP_BYTES + 1);
    expect(f.handle.close).toHaveBeenCalledTimes(1);
  });

  test('drops a UTF-8 BOM so the text parses as JSON', async () => {
    const f = fakeFile('b.json', new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('{}')]));
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    expect(await pickBackupText()).toBe('{}');
  });

  test('null on cancel', async () => {
    mockFs.pickFile.mockResolvedValue({ canceled: true, result: null });
    expect(await pickBackupText()).toBeNull();
  });

  test('null when the picker throws', async () => {
    mockFs.pickFile.mockRejectedValue(new Error('nope'));
    expect(await pickBackupText()).toBeNull();
  });

  test('too-big when more than the limit comes back, whatever size the provider reports', async () => {
    const f = fakeFile('b.json', new Uint8Array(MAX_BACKUP_BYTES + 1000));
    f.size = 0;
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    await expect(pickBackupText()).rejects.toBeInstanceOf(BackupError);
    await expect(pickBackupText()).rejects.toMatchObject({ reason: 'too-big' });
    expect(f.handle.readBytes).toHaveBeenCalledWith(MAX_BACKUP_BYTES + 1);
    expect(f.handle.close).toHaveBeenCalledTimes(2);
  });

  test('exactly the limit is still read', async () => {
    const f = fakeFile('b.json', new Uint8Array(MAX_BACKUP_BYTES).fill(32));
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    expect(await pickBackupText()).toHaveLength(MAX_BACKUP_BYTES);
  });

  test('falls back to text() when the bounded read returns 0 bytes (no reported size)', async () => {
    const f = fakeFile('b.json', new Uint8Array(0));
    f.text.mockResolvedValue('{"v":3}');
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    expect(await pickBackupText()).toBe('{"v":3}');
    expect(f.handle.close).toHaveBeenCalledTimes(1);
    expect(f.text).toHaveBeenCalledTimes(1);
  });

  test('falls back to text() when open() fails (not seekable)', async () => {
    const f = fakeFile('b.json');
    f.open.mockImplementation(() => {
      throw new Error('not seekable');
    });
    f.text.mockResolvedValue('{"v":4}');
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    expect(await pickBackupText()).toBe('{"v":4}');
  });

  test('falls back to text() when readBytes fails, and closes the handle', async () => {
    const f = fakeFile('b.json');
    f.handle.readBytes.mockRejectedValue(new Error('read'));
    f.text.mockResolvedValue('{"v":5}');
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    expect(await pickBackupText()).toBe('{"v":5}');
    expect(f.handle.close).toHaveBeenCalledTimes(1);
  });

  test('does not fall back after a successful read, and too-big never falls back', async () => {
    const f = fakeFile('b.json', '{"v":1}');
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    await pickBackupText();
    const big = fakeFile('b.json', new Uint8Array(MAX_BACKUP_BYTES + 1));
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: big });
    await expect(pickBackupText()).rejects.toMatchObject({ reason: 'too-big' });
    expect(f.text).not.toHaveBeenCalled();
    expect(big.text).not.toHaveBeenCalled();
  });

  test('a failure of the fallback read propagates', async () => {
    const f = fakeFile('b.json', new Uint8Array(0));
    f.text.mockRejectedValue(new Error('text'));
    mockFs.pickFile.mockResolvedValue({ canceled: false, result: f });
    await expect(pickBackupText()).rejects.toThrow('text');
  });
});
