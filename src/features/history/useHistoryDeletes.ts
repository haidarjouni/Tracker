import type { SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { deleteMeasurement, upsertMeasurement, type Measurement, type MetricType } from '@/db/measurements';
import { deleteOutcome } from '@/lib/saveOutcome';
import type { Units } from '@/lib/units';
import { motion } from '@/theme/tokens';
import { announce } from '@/ui/a11y';
import type { SnackbarMessage } from '@/components/Snackbar';

type Entries = Record<MetricType, Measurement[]>;
export type DeleteVia = 'swipe' | 'action' | 'sheet';

type Options = {
  db: SQLiteDatabase;
  entries: Entries;
  reload: () => Promise<void>;
  units: Units;
  today: string;
  showSnack: (text: string, action?: SnackbarMessage['action'], delay?: number, spoken?: string) => void;
  // From the trigger until the row's collapse has settled (delay-follow + the height spring).
  collapseMs?: number;
  // Called, and awaited, just before a delete or an Undo changes the list, so the list can arm its row motion.
  onMotion?: (cause: 'delete' | 'undo') => Promise<void> | void;
};

const COLLAPSE_MS = motion.delayFollow + 300;
const SNACK_DELAY = 200; // history.md §8 row 8
const RESTORED_MS = 600;
const key = (row: Measurement) => `${row.type}:${row.date}`;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// History deletes (history.md §8): rows leave with a collapse, Undo restores them. `visible` is what the
// list shows: rows still collapsing stay in it even after a reload dropped them; rows whose collapse ended
// are left out until a successful load no longer has them (a failed reload keeps the old data).
// `remaining` leaves out every deleted row (filter counts).
export function useHistoryDeletes({ db, entries, reload, units, today, showSnack, collapseMs = COLLAPSE_MS, onMotion }: Options) {
  const [leaving, setLeaving] = useState<ReadonlyMap<number, Measurement>>(new Map());
  // id -> created_at: SQLite reuses the highest id, so a row is only the deleted one if both match.
  const [gone, setGone] = useState<ReadonlyMap<number, string>>(new Map());
  const [restored, setRestored] = useState<ReadonlySet<string>>(new Set());
  // Each running delete holds a token; Undo revokes it, so a late collapse never hides the restored row.
  const tokens = useRef(new Map<number, symbol>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const latest = useRef(entries);

  const find = (e: Entries, id: number) => e.weight.find((r) => r.id === id) ?? e.waist.find((r) => r.id === id) ?? e.steps.find((r) => r.id === id);
  const has = (e: Entries, id: number) => find(e, id) !== undefined;
  const isGone = (r: Measurement) => gone.get(r.id) === r.created_at;

  // A new entries object means a load succeeded: forget ids it no longer has (adjusted during render).
  const [seen, setSeen] = useState(entries);
  if (seen !== entries) {
    setSeen(entries);
    const keep = [...gone].filter(([id, created]) => find(entries, id)?.created_at === created);
    if (keep.length !== gone.size) setGone(new Map(keep));
  }
  useEffect(() => {
    latest.current = entries;
  }, [entries]);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  const drop = (id: number) => {
    setLeaving((m) => {
      const next = new Map(m);
      next.delete(id);
      return next;
    });
  };

  const flagRestored = (row: Measurement) => {
    const k = key(row);
    clearTimeout(timers.current.get(k));
    setRestored((s) => new Set(s).add(k));
    // Only the reopening itself plays; a row scrolled into view later is simply there.
    timers.current.set(
      k,
      setTimeout(() => {
        timers.current.delete(k);
        setRestored((s) => new Set([...s].filter((x) => x !== k)));
      }, RESTORED_MS),
    );
  };

  const undo = async (row: Measurement) => {
    await onMotion?.('undo');
    return upsertMeasurement(db, row.type, row.date, row.value).then(
      async () => {
        // SQLite may hand the restored row the deleted row's id again.
        tokens.current.delete(row.id);
        drop(row.id);
        setGone((g) => new Map([...g].filter(([id]) => id !== row.id)));
        flagRestored(row);
        await reload();
        announce('Entry restored.');
      },
      () => showSnack("Couldn't undo. The entry is still deleted."),
    );
  };

  // Swipe and the "Delete entry" action write here; the sheet (via 'sheet') has already written.
  // Resolves true once the row is deleted and its collapse has settled.
  const remove = async (row: Measurement, via: DeleteVia): Promise<boolean> => {
    await onMotion?.('delete');
    const token = Symbol(row.id);
    tokens.current.set(row.id, token);
    setLeaving((m) => new Map(m).set(row.id, row));
    if (via !== 'sheet') {
      try {
        await deleteMeasurement(db, row.id);
      } catch {
        tokens.current.delete(row.id);
        await onMotion?.('undo'); // the row comes back like an Undo
        drop(row.id); // the row reopens
        showSnack("Couldn't delete this entry. Try again.");
        return false;
      }
    }
    const out = deleteOutcome(row, units, today);
    showSnack(out.snackbar, { label: 'Undo', a11yLabel: 'Undo delete', onPress: () => undo(row) }, SNACK_DELAY, out.spoken);
    // The list drops the row only once its collapse has settled, so nothing below jumps.
    await wait(collapseMs);
    if (tokens.current.get(row.id) !== token) return true; // undone meanwhile
    tokens.current.delete(row.id);
    if (find(latest.current, row.id)?.created_at === row.created_at) setGone((g) => new Map(g).set(row.id, row.created_at));
    drop(row.id);
    await reload();
    return true;
  };

  const without = (e: Entries, skip: (r: Measurement) => boolean): Entries => ({
    weight: e.weight.filter((r) => !skip(r)),
    waist: e.waist.filter((r) => !skip(r)),
    steps: e.steps.filter((r) => !skip(r)),
  });

  // Collapsing rows a reload already dropped go back in, in date order.
  const visible = without(entries, isGone);
  for (const row of leaving.values()) {
    if (has(visible, row.id)) continue;
    visible[row.type] = [...visible[row.type], row].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  return {
    visible,
    remaining: without(entries, (r) => isGone(r) || leaving.has(r.id)),
    leaving: leaving as ReadonlyMap<number, Measurement>,
    // `type:date` of rows reopening after Undo.
    restored,
    remove,
  };
}
