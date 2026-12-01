import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button } from '../Button';

describe('Button', () => {
  test('calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button variant="filled" label="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByText('Save'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('disabled does not press', async () => {
    const onPress = jest.fn();
    await render(<Button variant="filled" label="Save" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByText('Save'));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Save', disabled: true })).toBeTruthy();
  });

  test('busy does not press', async () => {
    const onPress = jest.fn();
    await render(<Button variant="filled" label="Save" onPress={onPress} busy />);
    await fireEvent.press(screen.getByText('Save'));
    expect(onPress).not.toHaveBeenCalled();
  });

  test('label is the accessible name', async () => {
    await render(<Button variant="filled" label="Save" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
  });
});
