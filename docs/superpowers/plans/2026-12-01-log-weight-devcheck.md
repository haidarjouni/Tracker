# Phase 1 device checks (emulator Medium_Phone_API_35, Android 15)

TABULAR: ok
KEYBOARD: keyboard-controller
BACK: ok

- TABULAR: Manrope 600 `fontVariant: ['tabular-nums']`, `0123456789` and `1111111111` both measure width 241.14285278320312 in `onLayout`.
- KEYBOARD: `react-native-keyboard-controller` 1.22.7. Provider `KeyboardProvider` wraps the navigator in `src/app/_layout.tsx`. Hook `useReanimatedKeyboardAnimation()` returns `{ height, progress }`; `height` is a Reanimated shared value, negative while open (0 closed, about -292.2 dp with the numeric keyboard), so use `translateY: height`. Screen recording (frames at 10 fps) shows the view's bottom edge on the keyboard top while it closes; hide, show, hide cycles logged heights 0 -> -292.2 -> 0 with the same final value each time.
- BACK: `predictiveBackGestureEnabled: true` kept. `BackHandler` `hardwareBackPress` (returns true) incremented the counter on the back gesture (gesture nav, edge swipe) and on the Back key (3-button nav); the app stayed open.
- Note: the emulator AVD had `hw.keyboard = yes`, which hides Gboard's keys; set to `no` for the keyboard check.
- Note: in 3-button nav the bottom-pinned view drew under the nav bar, so pinned bottom UI must add the bottom safe-area inset.
