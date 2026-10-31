export type UnitSystem = 'metric' | 'imperial';

export type BodyRecord = {
  date: string;
  weightKg: number | null;
  waistCm: number | null;
  steps: number | null;
};

export type BodyDraft = { weight: string; waist: string; steps: string };
export type BodyErrors = Partial<Record<keyof BodyDraft, string>>;

export const measurementUnits = {
  metric: { weight: 'kg', waist: 'cm' },
  imperial: { weight: 'lb', waist: 'in' },
} as const;
