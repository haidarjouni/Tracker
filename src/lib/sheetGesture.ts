// Each function is a worklet: Reanimated runs it on the UI thread. Jest runs them as plain JS.
export function dragOffset(dy: number): number {
  'worklet';
  return dy >= 0 ? dy : Math.max(dy * 0.2, -16);
}

export function releaseAction(dy: number, vy: number, height: number): 'close' | 'stay' {
  'worklet';
  return vy >= 500 || (dy >= 0.3 * height && vy >= 0) ? 'close' : 'stay';
}
