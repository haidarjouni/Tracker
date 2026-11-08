import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { cssToReactNativeRuntime } from 'react-native-css-interop/css-to-rn';
import { injectData } from 'react-native-css-interop/dist/runtime/native/styles';

import { MotionView } from '@/components/ui/Motion';

const mockNativeStyleChecks = jest.fn();

// Jest uses Reanimated's web runtime, so also run the native style validator.
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<typeof import('react-native-reanimated')>(
    'react-native-reanimated',
  );
  const { checkSharedValueUsage } = jest.requireActual<{
    checkSharedValueUsage: (style: unknown) => void;
  }>('react-native-reanimated/src/hook/useAnimatedStyleCommon');
  return {
    ...actual,
    __esModule: true,
    useAnimatedStyle: (...args: Parameters<typeof actual.useAnimatedStyle>) => {
      const style = args[0]();
      checkSharedValueUsage(style);
      mockNativeStyleChecks(style);
      return actual.useAnimatedStyle(...args);
    },
  };
});

it('resolves NativeWind transitions without treating Reanimated metadata as native styles', async () => {
  injectData(
    cssToReactNativeRuntime(`
    .motion-card {
      padding: 16px;
      background-color: white;
      transition-property: background-color;
      transition-duration: 150ms;
    }
    .motion-card-dark { background-color: black; }
  `),
  );
  const { rerender } = await render(
    <MotionView testID="card" className="motion-card" transitionKey="weight">
      <Text>Weight</Text>
    </MotionView>,
  );
  expect(screen.getByTestId('card')).toHaveStyle({ padding: 16 });
  expect(mockNativeStyleChecks).toHaveBeenCalledWith(
    expect.objectContaining({ padding: 16 }),
  );
  await rerender(
    <MotionView
      testID="card"
      className="motion-card motion-card-dark"
      transitionKey="waist"
    >
      <Text>Waist</Text>
    </MotionView>,
  );
  expect(screen.getByText('Waist')).toBeTruthy();
  expect(screen.getByTestId('card')).toHaveStyle({ padding: 16 });
});
