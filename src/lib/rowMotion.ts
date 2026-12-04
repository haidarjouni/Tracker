import { motion } from '@/theme/tokens';

// How History's list cells move when a delete or an Undo changes the data (DESIGN.md §5.22). The cells are
// positioned by FlashList, so a removed or added row is a layout change: rows below slide to their new place
// on the UI thread (layout transition), the leaving row fades (exiting), the restored row fades in (entering).
export type RowMotionCause = 'delete' | 'undo';
export type Move = { kind: 'spring' | 'quick' | 'cut'; delay: number };
export type CellMotion = { layout: Move | null; entering: Move | null; exiting: Move | null };

const NONE: CellMotion = { layout: null, entering: null, exiting: null };

export function cellMotion(cause: RowMotionCause | null, reduced: boolean): CellMotion {
  if (cause === null) return NONE;
  if (cause === 'delete') {
    // Reduced: the row fades (dur-quick), then the gap closes instantly.
    return reduced
      ? { layout: { kind: 'cut', delay: motion.durQuick }, entering: null, exiting: { kind: 'quick', delay: 0 } }
      : {
          layout: { kind: 'spring', delay: motion.delayFollow },
          entering: null,
          exiting: { kind: 'spring', delay: motion.delayFollow },
        };
  }
  // Undo: instant under reduced motion.
  return reduced ? NONE : { layout: { kind: 'spring', delay: 0 }, entering: { kind: 'spring', delay: 0 }, exiting: null };
}
