import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ChoiceGroup } from '../ChoiceGroup';

const items = [
  { value: 'today' as const, label: 'Today' },
  { value: 'yesterday' as const, label: 'Yesterday' },
  { value: 'other' as const, label: 'Other date', icon: 'calendar' as const },
];

describe('ChoiceGroup', () => {
  test('selects on press', async () => {
    const onChange = jest.fn();
    await render(<ChoiceGroup variant="hug" label="Date" items={items} value="today" onChange={onChange} />);
    await fireEvent.press(screen.getByText('Yesterday'));
    expect(onChange).toHaveBeenCalledWith('yesterday', expect.any(Function));
  });

  test('exposes radios', async () => {
    await render(<ChoiceGroup variant="hug" label="Date" items={items} value="today" onChange={() => {}} />);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Today', checked: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Yesterday', checked: false })).toBeTruthy();
  });

  test('nothing selected', async () => {
    await render(<ChoiceGroup variant="fill" label="Direction" items={items} value={null} onChange={() => {}} />);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  });
});
