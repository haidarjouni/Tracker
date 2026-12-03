require('react-native-reanimated').setUpTests();
require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-keyboard-controller', () => jest.requireActual('react-native-keyboard-controller/jest'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
// Gesture Handler asks Worklets for the UI runtime, which the Jest (web) build of Worklets throws on.
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual('react-native-worklets'),
  getUIRuntimeHolder: () => ({}),
}));
// Compose views need the native module; the date picker dialog is never opened in tests.
jest.mock('@expo/ui/jetpack-compose', () => ({
  Host: ({ children }) => children,
  DatePickerDialog: () => null,
}));
// Skia needs its native module. Without a snapshot the theme reveal applies instantly; tests can resolve one.
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: () => null,
  Group: () => null,
  Image: () => null,
  Path: () => null,
  Circle: () => null,
  Picture: () => null,
  // The backup confetti records a picture per frame; tests never draw it.
  createPicture: () => ({}),
  PaintStyle: { Fill: 0, Stroke: 1 },
  StrokeCap: { Round: 1 },
  Skia: {
    Path: { Circle: () => ({}) },
    Color: (c) => c,
    Paint: () => ({ setAntiAlias() {}, setStrokeCap() {}, setColor() {} }),
  },
  makeImageFromView: jest.fn(() => Promise.reject(new Error('no snapshot in tests'))),
}));
// The mocked View's measureInWindow never calls back; the theme reveal origin waits on it.
require('react-native').View.prototype.measureInWindow = function (cb) {
  cb(0, 0, 0, 0);
};
