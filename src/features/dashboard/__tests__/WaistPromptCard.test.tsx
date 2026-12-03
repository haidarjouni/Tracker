import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { WaistPromptCard } from '../WaistPromptCard';

describe('WaistPromptCard', () => {
  test('never measured', async () => {
    const onLog = jest.fn();
    await render(<WaistPromptCard prompt={{ kind: 'never' }} units="metric" onLog={onLog} />);
    expect(screen.getByText('Measure your waist')).toBeTruthy();
    expect(screen.getByText('Once a week is enough.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Log waist' }));
    expect(onLog).toHaveBeenCalled();
  });

  test('due', async () => {
    await render(<WaistPromptCard prompt={{ kind: 'due', days: 9, cm: 91 }} units="imperial" onLog={() => {}} />);
    expect(screen.getByText('Time to measure your waist')).toBeTruthy();
    expect(screen.getByText('Last measured 9 days ago: 35.8 in')).toBeTruthy();
  });
});
