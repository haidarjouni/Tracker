export type OdometerPlan =
  | { kind: 'none' }
  | { kind: 'crossfade' }
  | { kind: 'roll'; changed: boolean[]; direction: 1 | -1 };

// Only same-length text with a known direction rolls digit by digit; anything else crossfades.
export function planOdometer(
  prev: string,
  next: string,
  prevNum: number | null,
  nextNum: number | null,
): OdometerPlan {
  if (prev === next) return { kind: 'none' };
  if (prev.length !== next.length || prevNum === null || nextNum === null) return { kind: 'crossfade' };
  const delta = nextNum - prevNum;
  if (delta === 0) return { kind: 'crossfade' };
  return {
    kind: 'roll',
    changed: prev.split('').map((c, i) => c !== next[i]),
    direction: delta > 0 ? 1 : -1,
  };
}
