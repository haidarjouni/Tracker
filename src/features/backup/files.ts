import { Directory, File, FileMode } from 'expo-file-system';
import { BackupError, MAX_BACKUP_BYTES } from '@/db/backup';

export class FolderLostError extends Error {
  constructor() {
    super('Backup folder not found');
    this.name = 'FolderLostError';
  }
}

// Decoded text after the last '/' or ':' ('primary:Download' gives 'Download').
function lastSegment(text: string): string {
  let decoded = text;
  try {
    decoded = decodeURIComponent(text);
  } catch {
    // keep the raw text
  }
  return decoded.split(/[/:]/).pop()?.trim() ?? '';
}

// shortcut: expo-file-system 58 has no display-name API; Directory.name is the URI's last segment, which can be
// an opaque document id on some providers (Google Drive). Upgrade when a display-name API lands.
export function folderName(uri: string, name?: string): string {
  return lastSegment(name ?? uri) || 'Folder set';
}

// pickDirectoryAsync throws on cancel and the two cannot be told apart, so every failure is a cancel.
export async function pickFolder(): Promise<{ uri: string; name: string } | null> {
  try {
    const directory = await Directory.pickDirectoryAsync();
    return { uri: directory.uri, name: folderName(directory.uri, directory.name) };
  } catch {
    return null;
  }
}

// File.create() does not work on content:// URIs, so createFile is used after deleting the same-name file.
// shortcut: File.name is the URI basename, not the provider's display name, so on some providers (Google Drive)
// the same-day file may not match and a duplicate is created. Upgrade if a display-name API lands.
// shortcut: list() is sync and queries each child, slow in a very large folder; fine for one file per export.
export async function writeBackup(folderUri: string, fileName: string, text: string): Promise<void> {
  const directory = new Directory(folderUri);
  if (!directory.exists) throw new FolderLostError();
  for (const item of directory.list()) {
    if (item instanceof File && (item.name === fileName || lastSegment(item.name) === fileName)) item.delete();
  }
  await directory.createFile(fileName, 'application/json').write(text);
}

// Reads at most MAX_BACKUP_BYTES + 1 bytes, so a huge file (or a provider that reports a wrong size) cannot exhaust
// memory; one byte over the limit means too-big.
// shortcut: a provider that reports no size (pipe-backed content:// FD) gives 0 bytes or a failed open, so then
// text() reads the whole file unbounded (parseBackup still rejects an over-long text). Upgrade if expo-file-system
// gains a streaming bounded read.
export async function pickBackupText(): Promise<string | null> {
  let picked;
  try {
    picked = await File.pickFileAsync({ mimeTypes: 'application/json' });
  } catch {
    return null;
  }
  if (picked.canceled) return null;
  const file = picked.result;
  let bytes: Uint8Array | null = null;
  try {
    const handle = file.open(FileMode.ReadOnly);
    try {
      bytes = await handle.readBytes(MAX_BACKUP_BYTES + 1);
    } finally {
      handle.close();
    }
  } catch {
    bytes = null; // not seekable: fall back to text()
  }
  if (bytes && bytes.length > MAX_BACKUP_BYTES) throw new BackupError('too-big');
  if (bytes && bytes.length > 0) return new TextDecoder().decode(bytes);
  return file.text();
}
