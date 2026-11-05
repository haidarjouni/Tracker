export type Metric = 'weight' | 'waist' | 'steps';

export const metricOptions = [
  { label: 'Weight', value: 'weight' },
  { label: 'Waist', value: 'waist' },
  { label: 'Steps', value: 'steps' },
] as const;
export type HomeRange = 7 | 30 | 90 | 'all';

export type ChartWindow = {
  start: string;
  end: string;
  canPrevious: boolean;
  canNext: boolean;
};

export type MeasurementPoint = {
  date: string;
  value: number;
  storedValue: number;
  day: number;
};

export type WeeklyAverage = {
  start: string;
  end: string;
  count: number;
  value: number | null;
  formatted: string;
  calculation: string;
  explanation: string;
};
