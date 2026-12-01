import { useSyncExternalStore } from 'react';

// How many dialogs are open. A sheet under a dialog hands Back to the dialog (no predictive scale).
let count = 0;
const subs = new Set<() => void>();

export function setDialogOpen(open: boolean): void {
  count += open ? 1 : -1;
  subs.forEach((s) => s());
}

export function useDialogOpen(): boolean {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => count > 0,
  );
}
