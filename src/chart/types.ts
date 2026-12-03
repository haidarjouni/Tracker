// Shared chart types. Contract: docs/superpowers/specs/2026-12-03-chart-engine-design.md

export type Range = '1W' | '1M' | '3M' | '1Y' | 'All';

export type ChartMode = 'line' | 'points' | 'bars';

// One value on one calendar day. `day` = dayIndex(date): whole days since 1970-01-01.
export type Point = { date: string; day: number; value: number };

// A bar covers a period: `date`/`day` is its first day, `span` its length in days (1, 7, or the days in its month).
// `value` is the mean of the logged days in the period; `hit` when value >= target.
export type Bar = { date: string; day: number; span: number; value: number; hit: boolean };

// The scrubbed mark: a dot/point (span 1) or a bar (span = its period).
// `line` = trend / 7-day average on that day (bars: on the period's last day), null when there is none.
export type Selection = { date: string; span: number; value: number; line: number | null; hit?: boolean };

export type YScale = {
  min: number;
  max: number;
  ticks: number[];
  goal: 'line' | 'pinnedBottom' | 'pinnedTop' | null;
};

export type DayWindow = { start: string; end: string };

// Affine map from data space (x = day index, y = value) to plot pixels: px = sx * day + tx, py = sy * value + ty.
export type Matrix = { sx: number; sy: number; tx: number; ty: number };
