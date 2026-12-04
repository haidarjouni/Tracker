import { describe, expect, test } from '@jest/globals';
import { exitAt, launchGeometry, launchPlan, tapAction } from '../launch';
import { motion } from '@/theme/tokens';

describe('launchPlan', () => {
  test('reduced motion does not play', () => {
    expect(launchPlan({ reducedMotion: true })).toEqual({ play: false });
  });

  test('seven glyph delays, one stagger apart', () => {
    const plan = launchPlan({ reducedMotion: false });
    if (!plan.play) throw new Error('should play');
    expect(plan).toMatchObject({ hold: 50, exitNotBefore: 770 });
    expect(plan.glyphDelays).toEqual([160, 200, 240, 280, 320, 360, 400]);
    plan.glyphDelays.slice(1).forEach((d, i) => expect(d - plan.glyphDelays[i]).toBe(motion.staggerEntrance));
  });
});

describe('exitAt', () => {
  test('waits while the app is not ready', () => expect(exitAt(null)).toBeNull());
  test('ready early: not before 770', () => expect(exitAt(40)).toBe(770));
  test('ready late: at ready', () => expect(exitAt(900)).toBe(900));
});

describe('tapAction', () => {
  test.each([
    [true, false, 'skip'],
    [true, true, 'ignore'],
    [false, false, 'ignore'],
    [false, true, 'ignore'],
  ])('ready %s, exiting %s -> %s', (ready, exiting, want) => {
    expect(tapAction({ ready, exiting })).toBe(want);
  });
});

describe('launchGeometry', () => {
  test('412 x 915', () => {
    const g = launchGeometry(412, 915);
    expect(g.origin.x).toBe(206);
    expect(g.origin.y).toBeCloseTo(456.09, 2);
    expect(g.kF).toBeCloseTo(0.217483, 6);
    expect(g.m).toBe(0.56);
    expect(g.symbolX).toBeCloseTo(-104.57, 2);
  });

  test('narrow window keeps the side margins', () => {
    const g = launchGeometry(300, 600);
    expect(g.kF).toBeCloseTo(236 / 1212.73, 9);
    expect(g.m).toBeCloseTo(g.kF / g.kN, 9);
    expect(1212.73 * g.kF).toBeLessThanOrEqual(300 - 64 + 1e-9);
  });

  test('a 328 dp window is not clamped', () => {
    expect(launchGeometry(328, 700).m).toBe(0.56);
  });
});
