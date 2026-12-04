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

describe('splash with the launch intro', () => {
  test('app ready does not fire the listeners; the intro exit fires them once', () => {
    const { splash, SplashScreen } = load();
    const cb = jest.fn();
    const ready = jest.fn();
    splash.beginIntro();
    splash.onSplashHidden(cb);
    splash.onAppReady(ready);
    splash.hideSplashOnce();
    expect(SplashScreen.hide).not.toHaveBeenCalled();
    expect(cb).not.toHaveBeenCalled();
    expect(ready).toHaveBeenCalledTimes(1);
    splash.introHandoff();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    splash.introExit();
    splash.introExit();
    expect(cb).toHaveBeenCalledTimes(1);
  });

  test('onAppReady after ready runs at once', () => {
    const { splash } = load();
    const ready = jest.fn();
    splash.beginIntro();
    splash.hideSplashOnce();
    splash.onAppReady(ready);
    expect(ready).toHaveBeenCalledTimes(1);
  });

  test('a failed intro falls back to app ready', () => {
    const { splash, SplashScreen } = load();
    const cb = jest.fn();
    splash.beginIntro();
    splash.onSplashHidden(cb);
    splash.introFailed();
    expect(cb).not.toHaveBeenCalled();
    splash.hideSplashOnce();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  test('a failure after app ready fires at once', () => {
    const { splash } = load();
    const cb = jest.fn();
    splash.beginIntro();
    splash.onSplashHidden(cb);
    splash.hideSplashOnce();
    splash.introFailed();
    expect(cb).toHaveBeenCalledTimes(1);
  });
});
