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

  test('keyboard defaults to decimal-pad and takes number-pad', async () => {
    await renderInput();
    expect(screen.getByLabelText('Weight in kilograms').props.keyboardType).toBe('decimal-pad');
    await render(
      <NumericInput value="" onChangeText={() => {}} placeholder="0" unit="steps" accessibilityLabel="Steps" hint="" invalid={false} keyboardType="number-pad" />,
    );
    expect(screen.getByLabelText('Steps').props.keyboardType).toBe('number-pad');
  });

  test('has its label', async () => {
    await renderInput();
    expect(screen.getByLabelText('Weight in kilograms')).toBeTruthy();
  });
});
