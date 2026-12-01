import { describe, expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Odometer } from '../Odometer';

function odo(text: string, value: number | null, animate = false) {
  return (
    <Odometer
      text={text}
      value={value}
      token="display"
      tone="text"
      animate={animate}
      delay={0}
      accessibilityLabel={`${text} kilograms`}
    />
  );
}

describe('Odometer', () => {
  test('exposes one label', async () => {
    await render(odo('82.4', 82.4));
    expect(screen.getByLabelText('82.4 kilograms')).toBeTruthy();
    // Cells are hidden from TalkBack
    expect(screen.queryByText('8')).toBeNull();
    expect(screen.queryByText('82.4')).toBeNull();
  });

  test('renders the new text after a change with animate false', async () => {
    await render(odo('82.4', 82.4));
    await screen.rerender(odo('82.1', 82.1));
    expect(screen.getByLabelText('82.1 kilograms')).toBeTruthy();
  });

  test('rolls without throwing when animate is true', async () => {
    await render(odo('82.4', 82.4, true));
    await screen.rerender(odo('82.1', 82.1, true));
    await screen.rerender(odo('100.0', 100, true));
    expect(screen.getByLabelText('100.0 kilograms')).toBeTruthy();
  });
});
