import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Platform, processColor } from 'react-native';
import { colors } from '@/theme/tokens';
import { RipplePressable } from '../RipplePressable';

// Pressable turns `android_ripple` into the host view's `nativeBackgroundAndroid`, on Android only.
const ripple = () => screen.getByTestId('p').props.nativeBackgroundAndroid;

describe('RipplePressable', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('default ripple is the text colour at 12% (light in Jest)', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await render(<RipplePressable testID="p" onPress={() => {}} />);
    expect(ripple()).toMatchObject({
      type: 'RippleAndroid',
      color: processColor(`${colors.light.text}1F`),
      borderless: false,
      rippleRadius: undefined,
    });
  });

  test('ripple={null} draws no ripple', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await render(<RipplePressable testID="p" ripple={null} onPress={() => {}} />);
    expect(ripple()).toBeUndefined();
  });

  test('forwards borderless and the radius', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await render(<RipplePressable testID="p" borderless rippleRadius={20} onPress={() => {}} />);
    expect(ripple()).toMatchObject({ borderless: true, rippleRadius: 20 });
  });
});
