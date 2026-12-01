import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { NumericInput } from '../NumericInput';

function renderInput(onChangeText = () => {}) {
  return render(
    <NumericInput
      value=""
      onChangeText={onChangeText}
      placeholder="82.6"
      unit="kg"
      accessibilityLabel="Weight in kilograms"
      hint="Last: 82.6 kg, yesterday"
      invalid={false}
    />,
  );
}

describe('NumericInput', () => {
  test('forwards text', async () => {
    const onChangeText = jest.fn();
    await renderInput(onChangeText);
    await fireEvent.changeText(screen.getByLabelText('Weight in kilograms'), '82,4');
    expect(onChangeText).toHaveBeenCalledWith('82,4');
  });

  test('has its label', async () => {
    await renderInput();
    expect(screen.getByLabelText('Weight in kilograms')).toBeTruthy();
  });
});
