import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { RangeTabs } from '../RangeTabs';

const items = [
  { value: 'weight' as const, label: 'Weight' },
  { value: 'waist' as const, label: 'Waist' },
  { value: '1w' as const, label: '1W', a11yLabel: '1 week' },
];

describe('RangeTabs', () => {
  test('press changes selection', async () => {
    const onChange = jest.fn();
    await render(<RangeTabs items={items} value="weight" onChange={onChange} accessibilityLabel="Entry type" />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Waist' }));
    expect(onChange).toHaveBeenCalledWith('waist');
  });

  test('exposes tabs with selected state', async () => {
    await render(<RangeTabs items={items} value="waist" onChange={() => {}} accessibilityLabel="Entry type" />);
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('tab', { name: 'Waist', selected: true })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Weight', selected: false })).toBeTruthy();
    expect(screen.getByRole('tab', { name: '1 week' })).toBeTruthy();
  });
});
