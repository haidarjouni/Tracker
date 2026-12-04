import { describe, expect, test } from '@jest/globals';
import { dotCenter, exitAt, farCorner, launchGeometry, launchPlan, tapAction } from '../launch';

describe('launchPlan', () => {
  test('reduced motion does not play', () => {
    expect(launchPlan({ reducedMotion: true })).toEqual({ play: false });
  });

  test('plays with the v2 timeline', () => {
    const plan = launchPlan({ reducedMotion: false });
    if (!plan.play) throw new Error('should play');
    expect(plan).toEqual({
      play: true,
      hold: 50,
      barAt: 110,
      strokeAt: 200,
      strokeMs: 320,
      landAt: 520,
      rippleMs: 380,
      wordAt: 560,
      exitNotBefore: 900,
    });
    expect(plan.landAt).toBe(plan.strokeAt + plan.strokeMs);
    const order = [plan.hold, plan.barAt, plan.strokeAt, plan.landAt, plan.wordAt, plan.exitNotBefore];
    order.slice(1).forEach((t, i) => expect(t).toBeGreaterThan(order[i]));
  });
});

describe('exitAt', () => {
  test('waits while the app is not ready', () => expect(exitAt(null)).toBeNull());
  test('ready early: not before 900', () => expect(exitAt(40)).toBe(900));
  test('ready late: at ready', () => expect(exitAt(1200)).toBe(1200));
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
    expect(g.m).toBeCloseTo(0.8, 9);
    expect(g.lift).toBeCloseTo(-30.2, 2);
    expect(g.wordY).toBeCloseTo(43.62, 2);
    expect(g.kWord).toBeCloseTo(0.233018, 6);
    expect(g.dotRest.x).toBeCloseTo(238.15, 1);
    expect(g.dotRest.y).toBeCloseTo(431.93, 1);
    expect(g.holeTarget).toBeCloseTo(562.6, 1);
  });

  test('360 x 800', () => {
    const g = launchGeometry(360, 800);
    expect(g.dotRest.x).toBeCloseTo(212.15, 1);
    expect(g.dotRest.y).toBeCloseTo(374.43, 1);
    expect(g.holeTarget).toBeCloseTo(499.5, 1);
  });

  test('narrow window keeps the side margins', () => {
    const g = launchGeometry(240, 600);
    const f = 176 / 205.37;
    expect(g.m).toBeCloseTo(0.8 * f, 9);
    expect(g.lift).toBeCloseTo(-30.2 * f, 9);
    // wordmark ink is 881.34 lockup units wide
    expect(881.34 * g.kWord).toBeCloseTo(240 - 64, 1);
  });
});

describe('dotCenter', () => {
  const g = launchGeometry(412, 915);
  test('p = 0 is the native splash dot', () => {
    const d = dotCenter(g, 0);
    expect(d.x).toBeCloseTo(g.origin.x + 40.18, 2);
    expect(d.y).toBeCloseTo(g.origin.y + 7.55, 2);
  });
  test('p = 1 is the rest centre', () => {
    const d = dotCenter(g, 1);
    expect(d.x).toBeCloseTo(g.dotRest.x, 9);
    expect(d.y).toBeCloseTo(g.dotRest.y, 9);
  });
});

describe('worklets', () => {
  // They run inside UI-thread derived values and reactions: losing the directive would crash at runtime.
  test.each([
    ['dotCenter', dotCenter],
    ['farCorner', farCorner],
  ])('%s is a worklet', (_n, fn) => {
    expect(typeof (fn as unknown as { __workletHash?: unknown }).__workletHash).toBe('number');
  });
});
