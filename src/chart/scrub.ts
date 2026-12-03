// Worklet-safe: plain arrays, no closures over imports (they run on the UI thread).

export function nearestIndex(days: number[], day: number): number {
  'worklet';
  if (days.length === 0) return -1;
  // First index with days[i] >= day, by binary search.
  let lo = 0;
  let hi = days.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (days[mid] < day) lo = mid + 1;
    else hi = mid;
  }
  if (lo === 0) return 0;
  if (lo === days.length) return lo - 1;
  return day - days[lo - 1] <= days[lo] - day ? lo - 1 : lo;
}

export function stepIndex(index: number, dir: 1 | -1, length: number): number {
  'worklet';
  if (length <= 0) return -1;
  return Math.min(length - 1, Math.max(0, index + dir));
}
