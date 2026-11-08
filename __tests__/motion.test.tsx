import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { useState } from 'react';
import { AccessibilityInfo, Text, TextInput } from 'react-native';

import {
  MotionModal,
  MotionProvider,
  MotionView,
  useReducedMotionPreference,
} from '@/components/ui/Motion';

let preferenceChanged: (value: boolean) => void;
let remove: jest.Mock;

beforeEach(() => {
  remove = jest.fn();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((event, listener) => {
      if (event === 'reduceMotionChanged') preferenceChanged = listener;
      return { remove };
    });
});

afterEach(() => jest.restoreAllMocks());

it('reads the system preference, follows live changes and removes its subscription', async () => {
  const { result, unmount } = await renderHook(useReducedMotionPreference, {
    wrapper: MotionProvider,
  });
  await waitFor(() => expect(result.current).toBe(false));
  await act(() => preferenceChanged(true));
  expect(result.current).toBe(true);
  await unmount();
  expect(remove).toHaveBeenCalledTimes(1);
});

it('keeps reduced motion enabled if reading the system setting fails', async () => {
  jest
    .mocked(AccessibilityInfo.isReduceMotionEnabled)
    .mockRejectedValue(new Error('Unavailable'));
  const { result } = await renderHook(useReducedMotionPreference, {
    wrapper: MotionProvider,
  });
  expect(result.current).toBe(true);
  await act(() => preferenceChanged(false));
  expect(result.current).toBe(false);
});

it('does not overwrite a live setting change with a late initial read', async () => {
  let finish!: (value: boolean) => void;
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { result } = await renderHook(useReducedMotionPreference, {
    wrapper: MotionProvider,
  });
  await act(() => preferenceChanged(true));
  await act(() => finish(false));
  expect(result.current).toBe(true);
});

it('retains input drafts when content transitions or Reduce Motion changes', async () => {
  function Draft() {
    const [value, setValue] = useState('');
    return (
      <TextInput
        accessibilityLabel="Draft"
        value={value}
        onChangeText={setValue}
      />
    );
  }
  function Content({ revision }: { revision: number }) {
    return (
      <MotionProvider>
        <MotionView transitionKey={revision}>
          <Draft />
        </MotionView>
      </MotionProvider>
    );
  }
  const { rerender } = await render(<Content revision={0} />);
  await fireEvent.changeText(screen.getByLabelText('Draft'), 'Keep this');
  await rerender(<Content revision={1} />);
  await act(() => preferenceChanged(true));
  expect(screen.getByLabelText('Draft')).toHaveDisplayValue('Keep this');
});

it('uses native modal fades and switches them off for reduced motion', async () => {
  await render(
    <MotionProvider>
      <MotionModal visible testID="motion-modal">
        <Text>Options</Text>
      </MotionModal>
    </MotionProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId('motion-modal').props.animationType).toBe('fade'),
  );
  await act(() => preferenceChanged(true));
  expect(screen.getByTestId('motion-modal').props.animationType).toBe('none');
});
