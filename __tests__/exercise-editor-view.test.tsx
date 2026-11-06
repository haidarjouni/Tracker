import { fireEvent, render, screen } from '@testing-library/react-native';
import { Keyboard } from 'react-native';

import CustomExerciseScreen from '@/features/exercises/screens/CustomExerciseScreen';
import { useCustomExerciseEditor } from '@/features/exercises/useCustomExerciseEditor';

const mockBack = jest.fn();
const mockShow = jest.fn();
jest.mock('@/features/exercises/useCustomExerciseEditor', () => ({
  useCustomExerciseEditor: jest.fn(),
}));
jest.mock('@/features/exercises/useExerciseEditorNavigation', () => ({
  useExerciseEditorNavigation: () => mockBack,
}));
jest.mock('@/features/exercises/photos', () => ({ photoUri: () => undefined }));
jest.mock('@/components/ui/SaveNotice', () => ({
  useSaveNotice: () => ({ show: mockShow }),
}));
jest.mock('@/theme/AppThemeProvider', () => ({
  useAppTheme: () => ({
    colors: jest.requireActual('@/theme/tokens.json').light,
  }),
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const makeEditor = (): ReturnType<typeof useCustomExerciseEditor> => ({
  id: undefined,
  draft: {
    name: '',
    equipment: '',
    mode: 'weight_reps',
    primaryMuscle: '',
    secondaryMuscles: [],
    instructions: [],
    photoPath: null,
    isUnilateral: false,
  },
  photo: { kind: 'keep' },
  dirty: false,
  loading: false,
  loadError: '',
  error: '',
  saving: false,
  picking: false,
  saved: false,
  load: jest.fn(),
  edit: jest.fn(),
  pickPhoto: jest.fn(),
  removePhoto: jest.fn(),
  save: jest.fn().mockResolvedValue(false),
  requestChange: jest.fn(),
});

beforeEach(() => jest.clearAllMocks());

it('keeps labeled fields and Save inside a keyboard-aware scroll view', async () => {
  const editor = makeEditor();
  jest.mocked(useCustomExerciseEditor).mockReturnValue(editor);
  await render(<CustomExerciseScreen />);
  expect(screen.getByLabelText('Exercise name')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Equipment *: Choose equipment' }),
  ).toBeTruthy();
  expect(
    screen.getByRole('button', {
      name: 'Primary muscle *: Choose primary muscle',
    }),
  ).toBeTruthy();
  expect(
    screen.getByLabelText('Exercise instructions, one step per line'),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Save exercise' })).toBeEnabled();
  expect(
    screen.container.queryAll(
      (node) => node.props.keyboardShouldPersistTaps === 'handled',
    ).length,
  ).toBeGreaterThan(0);
  await fireEvent.changeText(screen.getByLabelText('Exercise name'), 'My Curl');
  expect(editor.edit).toHaveBeenCalledWith('name', 'My Curl');
  await fireEvent.changeText(
    screen.getByLabelText('Exercise instructions, one step per line'),
    'Stand tall.\nCurl slowly.',
  );
  expect(editor.edit).toHaveBeenCalledWith('instructions', [
    'Stand tall.',
    'Curl slowly.',
  ]);
  const dismiss = jest.spyOn(Keyboard, 'dismiss');
  await fireEvent.press(screen.getByRole('button', { name: 'Save exercise' }));
  expect(dismiss).toHaveBeenCalledTimes(1);
  dismiss.mockRestore();
});

it('locks tracking mode for saved entries and keeps errors readable without navigating away', async () => {
  const editor = {
    ...makeEditor(),
    id: 'custom:old',
    error: 'Could not save your exercise. Your edits are still here.',
  };
  jest.mocked(useCustomExerciseEditor).mockReturnValue(editor);
  await render(<CustomExerciseScreen id="custom:old" />);
  expect(
    screen.getByRole('button', { name: 'Tracking mode *: Weight + reps' }),
  ).toBeDisabled();
  expect(screen.getByRole('alert')).toHaveTextContent(/edits are still here/);
  await fireEvent.press(screen.getByRole('button', { name: 'Save exercise' }));
  expect(editor.save).toHaveBeenCalledTimes(1);
  expect(mockBack).not.toHaveBeenCalled();
});

it('disables Save while a photo is being selected', async () => {
  jest
    .mocked(useCustomExerciseEditor)
    .mockReturnValue({ ...makeEditor(), picking: true });
  await render(<CustomExerciseScreen />);
  expect(screen.getByRole('button', { name: 'Save exercise' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Opening photos…' }),
  ).toBeDisabled();
});
