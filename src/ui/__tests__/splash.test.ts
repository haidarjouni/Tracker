import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';

jest.mock('expo-splash-screen', () => ({ hide: jest.fn() }));

// require inside isolateModules gives each test fresh module-level state.
/* eslint-disable @typescript-eslint/no-require-imports */
function load() {
  let splash!: typeof import('../splash');
  let SplashScreen!: { hide: jest.Mock };
  jest.isolateModules(() => {
    SplashScreen = require('expo-splash-screen');
    splash = require('../splash');
  });
  return { splash, SplashScreen };
}

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('splash', () => {
  test('hides once', () => {
    const { splash, SplashScreen } = load();
    splash.hideSplashOnce();
    splash.hideSplashOnce();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  test('late subscriber runs at once', () => {
    const { splash } = load();
    const cb = jest.fn();
    splash.hideSplashOnce();
    splash.onSplashHidden(cb);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  test('cap hides after 500 ms', () => {
    const { splash, SplashScreen } = load();
    splash.startSplashCap();
    jest.advanceTimersByTime(499);
    expect(SplashScreen.hide).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  test('unsubscribe', () => {
    const { splash } = load();
    const cb = jest.fn();
    splash.onSplashHidden(cb)();
    splash.hideSplashOnce();
    expect(cb).not.toHaveBeenCalled();
  });

  test('a throwing listener does not stop the others', () => {
    const { splash } = load();
    const err = jest.spyOn(console, 'error').mockImplementation(() => {});
    const after = jest.fn();
    splash.onSplashHidden(() => {
      throw new Error('boom');
    });
    splash.onSplashHidden(after);
    splash.hideSplashOnce();
    expect(after).toHaveBeenCalledTimes(1);
    err.mockRestore();
  });
});
