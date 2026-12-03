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
// Canvas and Group render their children, so the chart's mark components mount and their derived
// values run; the path, matrix and font calls those make are stubbed. Drawing nodes are jest.fn()
// so a test can read the props they received.
jest.mock('@shopify/react-native-skia', () => {
  const path = () => ({ copy: path });
  const builder = () => {
    const b = {};
    for (const m of ['moveTo', 'lineTo', 'transform', 'addPath']) b[m] = () => b;
    b.build = path;
    return b;
  };
  const matrix = () => {
    const m = {};
    for (const k of ['translate', 'scale']) m[k] = () => m;
    return m;
  };
  const font = { getTextWidth: () => 0, getSize: () => 12 };
  return {
    Canvas: ({ children }) => children ?? null,
    Group: ({ children }) => children ?? null,
    Image: () => null,
    Path: jest.fn(() => null),
    Circle: jest.fn(() => null),
    Line: jest.fn(() => null),
    Points: jest.fn(() => null),
    Text: jest.fn(() => null),
    DashPathEffect: () => null,
    Picture: () => null,
    // The backup confetti records a picture per frame; tests never draw it.
    createPicture: () => ({}),
    PaintStyle: { Fill: 0, Stroke: 1 },
    StrokeCap: { Round: 1 },
    Skia: {
      Path: { Circle: () => ({}), MakeFromSVGString: jest.fn(path), Make: path },
      PathBuilder: { Make: builder, MakeFromPath: builder },
      Matrix: matrix,
      ContourMeasureIter: () => ({ next: () => null }),
      Color: (c) => c,
      Paint: () => ({ setAntiAlias() {}, setStrokeCap() {}, setColor() {} }),
    },
    matchFont: () => font,
    listFontFamilies: () => ['Manrope'],
    useFont: () => null,
    vec: (x = 0, y = x) => ({ x, y }),
    makeImageFromView: jest.fn(() => Promise.reject(new Error('no snapshot in tests'))),
  };
});
// The mocked View's measureInWindow never calls back; the theme reveal origin waits on it.
require('react-native').View.prototype.measureInWindow = function (cb) {
  cb(0, 0, 0, 0);
};
