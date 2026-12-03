import type { BackupCounts, BackupErrorReason } from '@/db/backup';
import type { MetricType } from '@/db/measurements';
import { relativeDay, toISODate } from '@/lib/dates';

// Copy for the import dialog, the import snackbar and the celebration counts (settings.md §14.8, §14.9).

const TYPES: MetricType[] = ['weight', 'waist', 'steps'];
// [singular, plural] on screen and spoken; "52 waist" on screen, "52 waist measurements" for TalkBack.
const WORDS: Record<MetricType, { shown: [string, string]; spoken: [string, string] }> = {
  weight: { shown: ['weigh-in', 'weigh-ins'], spoken: ['weigh-in', 'weigh-ins'] },
  waist: { shown: ['waist', 'waist'], spoken: ['waist measurement', 'waist measurements'] },
  steps: { shown: ['step day', 'step days'], spoken: ['step day', 'step days'] },
};

// Worklet: the celebration count-up formats on the UI thread.
export function groupDigits(n: number): string {
  'worklet';
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export type CountPart = { type: MetricType; n: number; word: string; spoken: string };

// Non-zero types in fixed order; the word follows the final number (singular for 1).
export function countParts(counts: BackupCounts): CountPart[] {
  return TYPES.filter((t) => counts[t] > 0).map((type) => {
    const n = counts[type];
    const i = n === 1 ? 0 : 1;
    return { type, n, word: WORDS[type].shown[i], spoken: WORDS[type].spoken[i] };
  });
}

// "365 weigh-ins, 52 waist and 340 step days"; '' when there are no entries.
export function countsText(counts: BackupCounts, spoken = false): string {
  const parts = countParts(counts).map((p) => `${groupDigits(p.n)} ${spoken ? p.spoken : p.word}`);
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

function fileDay(exportedAt: string, today: string, locale?: string): string {
  const day = toISODate(new Date(exportedAt));
  const words = relativeDay(day, today, locale);
  return day.slice(0, 4) === today.slice(0, 4) || words === 'yesterday' ? words : `${words} ${day.slice(0, 4)}`;
}

export function importDialogBody(
  preview: { exportedAt: string; counts: BackupCounts; replaced: number },
  today: string,
  locale?: string,
): string {
  const from = `Backup from ${fileDay(preview.exportedAt, today, locale)}`;
  const list = countsText(preview.counts);
  const n = preview.replaced;
  const paragraphs = list
    ? [
        `${from}: ${list}.`,
        n === 0
          ? "None of your entries will be replaced. The file's entries are added."
          : `${groupDigits(n)} of your entries will be replaced by the file's ${n === 1 ? 'value' : 'values'}. Your other entries stay.`,
      ]
    : [`${from}: settings only, no entries.`];
  return [...paragraphs, 'Your theme, units and goal will be replaced too.'].join('\n\n');
}

export function importDoneText(counts: BackupCounts, spoken = false): string {
  return `Backup imported: ${countsText(counts, spoken) || 'settings only'}.`;
}

// 'read': the picked file could not be opened.
export function importErrorBody(reason: BackupErrorReason | 'read', exampleFileName: string): string {
  const body = {
    'too-big': "It's too big to be a Tracker backup.",
    'not-json': "Tracker can't read this file. It may be damaged, or not a backup.",
    'not-backup': `This isn't a Tracker backup. Backups are named like ${exampleFileName}.`,
    'newer-version': 'This backup was made by a newer version of Tracker. Update the app, then try again.',
    invalid: "Some entries or settings in this backup aren't valid, so Tracker can't use it.",
    read: "Tracker couldn't open this file. Try again, or pick another file.",
  }[reason];
  return `${body} Nothing was changed.`;
}
