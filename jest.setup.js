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
