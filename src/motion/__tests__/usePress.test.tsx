import { describe, expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { usePress } from '../usePress';

function Probe() {
  const { animatedStyle } = usePress({ scale: 'compact', morph: true });
  return <Animated.View testID="probe" style={animatedStyle} />;
}

describe('usePress', () => {
  test('default rest radius is 24 (half of a 48 dp button)', async () => {
    await render(<Probe />);
    expect(StyleSheet.flatten(screen.getByTestId('probe').props.style)).toMatchObject({ borderRadius: 24 });
  });
});
