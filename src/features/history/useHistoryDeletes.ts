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
  // From the trigger until the row's exit has played (delay-follow + the spring); the reload waits for it.
  collapseMs?: number;
  // Called, and awaited, just before a delete or an Undo changes the list, so the list can arm its row motion.
  onMotion?: (cause: 'delete' | 'undo') => Promise<void> | void;
};

const COLLAPSE_MS = motion.delayFollow + 300;
const SNACK_DELAY = 200; // history.md §8 row 8
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// History deletes (history.md §8): a deleted row leaves the list at once, Undo restores it. `remaining` is what
// the list shows: it leaves out rows being deleted and rows deleted until a successful load no longer has them
// (a failed reload keeps the old data).
export function useHistoryDeletes({ db, entries, reload, units, today, showSnack, collapseMs = COLLAPSE_MS, onMotion }: Options) {
  const [leaving, setLeaving] = useState<ReadonlyMap<number, Measurement>>(new Map());
  // id -> created_at: SQLite reuses the highest id, so a row is only the deleted one if both match.
  const [gone, setGone] = useState<ReadonlyMap<number, string>>(new Map());
  // Each running delete holds a token; Undo revokes it, so a late collapse never hides the restored row.
  const tokens = useRef(new Map<number, symbol>());
  const latest = useRef(entries);

  const find = (e: Entries, id: number) => e.weight.find((r) => r.id === id) ?? e.waist.find((r) => r.id === id) ?? e.steps.find((r) => r.id === id);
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

  const drop = (id: number) => {
    setLeaving((m) => {
      const next = new Map(m);
      next.delete(id);
      return next;
    });
  };

  const undo = async (row: Measurement) => {
    await onMotion?.('undo');
    return upsertMeasurement(db, row.type, row.date, row.value).then(
      async () => {
        // SQLite may hand the restored row the deleted row's id again.
        tokens.current.delete(row.id);
        drop(row.id);
        setGone((g) => new Map([...g].filter(([id]) => id !== row.id)));
        await reload();
        announce('Entry restored.');
      },
      () => showSnack("Couldn't undo. The entry is still deleted."),
    );
  };

  // Swipe and the "Delete entry" action write here; the sheet (via 'sheet') has already written.
  // Resolves true once the row is deleted and its exit has played; false if it failed or is already being deleted.
  const remove = async (row: Measurement, via: DeleteVia): Promise<boolean> => {
    // A second request for a row already on its way out (a double tap on "Delete entry") does nothing.
    if (tokens.current.has(row.id)) return false;
    const token = Symbol(row.id);
    tokens.current.set(row.id, token);
    await onMotion?.('delete');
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
    // The reload waits for the exit, so nothing moves twice.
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

  return {
    remaining: without(entries, (r) => isGone(r) || leaving.has(r.id)),
    leaving: leaving as ReadonlyMap<number, Measurement>,
    remove,
  };
}
