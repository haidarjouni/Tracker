import {
  axisValue,
  chartGeometry,
  nearestPoint,
} from '@/features/home/chartGeometry';
import { chartWindow, measurementPoints } from '@/features/home/model';
import type { BodyRecord } from '@/features/body/types';

const window = chartWindow('2026-11-08', 7);
const records: BodyRecord[] = [
  { date: '2026-11-02', weightKg: 80, waistCm: null, steps: null },
  { date: '2026-11-03', weightKg: 79.8, waistCm: null, steps: null },
  { date: '2026-11-06', weightKg: 79.6, waistCm: null, steps: null },
];

it('spaces actual points proportionally and closes the fill at the final point', () => {
  const points = measurementPoints(records, 'weight', 'metric', window);
  const geometry = chartGeometry(points, window, 312);
  expect(geometry.x).toEqual([6, 56, 206]);
  expect(geometry.gaps).toEqual([50, 150, 0]);
  expect(geometry.initialSpacing + geometry.spacing * (points.length - 1)).toBe(
    206,
  );
  expect(geometry.endSpacing).toBe(106);
  expect(points).toHaveLength(3);
});

it('selects the nearest actual point at gaps and both chart edges', () => {
  expect(nearestPoint([6, 56, 206], -100)).toBe(0);
  expect(nearestPoint([6, 56, 206], 100)).toBe(1);
  expect(nearestPoint([6, 56, 206], 150)).toBe(2);
  expect(nearestPoint([6, 56, 206], 400)).toBe(2);
});

it('keeps a single point at its calendar position with no synthetic interval', () => {
  const points = measurementPoints([records[1]], 'weight', 'metric', window);
  expect(chartGeometry(points, window, 312)).toEqual({
    x: [56],
    initialSpacing: 56,
    endSpacing: 256,
    spacing: 0,
    gaps: [0],
  });
  expect(nearestPoint([56], 300)).toBe(0);
});

it('keeps axis labels short for unusually large values without changing normal values', () => {
  expect(axisValue(80.5)).toBe('80.5');
  expect(axisValue(10000)).toBe('1e4');
  expect(axisValue(123456789012345)).toBe('1.2e14');
});
