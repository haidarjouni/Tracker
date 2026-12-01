import { motion } from '@/theme/tokens';

export type Cause = 'sheet' | 'undo';

// Plain TS, no Reanimated: callers schedule the effects with these delays (ms).
export function delays(cause: Cause, logCardChanged: boolean) {
  if (cause === 'undo') return { card: 0, stats: motion.delayCascade, snackbar: 0 };
  return {
    card: motion.delayFollow,
    stats: logCardChanged ? motion.delayFollow + motion.delayCascade : motion.delayFollow,
    snackbar: 200, // dashboard P7.2 d / P7.3 D6
  };
}
