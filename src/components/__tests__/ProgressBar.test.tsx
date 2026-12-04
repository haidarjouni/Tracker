import { afterEach, describe, expect, test } from '@jest/globals';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { getAnimatedStyle as getStyle } from 'react-native-reanimated';
import { schemeValue } from '@/hooks/useScheme';
import { ProgressBar } from '../ProgressBar';

// TS resolves Reanimated's web typings, where this test helper is declared without arguments.
const getAnimatedStyle = getStyle as unknown as (el: unknown) => Record<string, unknown>;

const bar = (value: number, max = 10000) => (
  <ProgressBar value={value} max={max} accessibilityLabel={`Steps today, ${value} of ${max}`} />
);

describe('ProgressBar', () => {
  afterEach(() => schemeValue.set('light'));

  test('exposes role, value text and the clamped value', async () => {
    await render(bar(6240));
    const el = screen.getByRole('progressbar');
    expect(el.props.accessibilityValue).toEqual({ min: 0, max: 10000, now: 6240, text: 'Steps today, 6240 of 10000' });
  });

  test('clamps above max', async () => {
    await render(bar(12480));
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(10000);
  });

  // Jest renders the light theme: data #0E8C7E, positive #047857.
  test('fill is data below max and positive at max', async () => {
    await render(bar(9999));
    expect(getAnimatedStyle(screen.getByTestId('progress-fill'))).toMatchObject({ backgroundColor: 'rgba(14, 140, 126, 1)' });
    await screen.rerender(bar(10000));
    expect(getAnimatedStyle(screen.getByTestId('progress-fill'))).toMatchObject({ backgroundColor: 'rgba(4, 120, 87, 1)' });
  });

  // Dark data #5EEAD4: the worklet reads the scheme itself, no re-render.
  test('fill follows the scheme value', async () => {
    await render(bar(9999));
    await act(async () => schemeValue.set('dark'));
    // The mapper runs on the next frame.
    await waitFor(() =>
      expect(getAnimatedStyle(screen.getByTestId('progress-fill'))).toMatchObject({ backgroundColor: 'rgba(94, 234, 212, 1)' }),
    );
  });

  test('zero draws no fill', async () => {
    await render(bar(0));
    expect(getAnimatedStyle(screen.getByTestId('progress-fill'))).toMatchObject({ width: 0 });
  });
});
