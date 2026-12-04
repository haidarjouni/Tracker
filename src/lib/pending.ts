// History filter pending state (history.md "Filter pending state"). Runs on the UI thread, so it is a worklet.
// `elapsed` is the time since the chip press. Returns null when nothing has been shown yet (cancel),
// else how long to keep the treatment before it lifts.
export function pendingHold(elapsed: number, showAfter: number, minVisible: number): number | null {
  'worklet';
  if (elapsed < showAfter) return null;
  return Math.max(0, showAfter + minVisible - elapsed);
}
