import { describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { Measurement } from '@/db/measurements';
import { HistoryRow } from '../HistoryRow';

const TODAY = '2026-12-03';
const row = (type: Measurement['type'], value: number, date = '2026-11-30'): Measurement => ({
  id: 1,
  type,
  date,
  value,
  created_at: '',
});

function renderRow(entry: Measurement, goalHit = false, units: 'metric' | 'imperial' = 'metric') {
  return render(
    <GestureHandlerRootView>
      <HistoryRow
        entry={entry}
        goalHit={goalHit}
        units={units}
        today={TODAY}
        stacked={false}
        leaving={false}
        onPress={jest.fn()}
        onDelete={jest.fn()}
      />
    </GestureHandlerRootView>,
  );
}

// Dates follow the device locale (en-GB or en-US in CI).
const hidden = { includeHiddenElements: true };

describe('HistoryRow', () => {
  test('weight row: value, unit, type, date and spoken label', async () => {
    await renderRow(row('weight', 82.4));
    expect(screen.getByText('82.4', hidden)).toBeTruthy();
    expect(screen.getByText('kg', hidden)).toBeTruthy();
    expect(screen.getByText('Weight', hidden)).toBeTruthy();
    expect(screen.getByText(/^Mon (30 Nov|Nov 30)$/, hidden)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Weight, 82\.4 kilograms, Monday (30 November|November 30)\.$/ })).toBeTruthy();
    expect(screen.queryByTestId('goal-hit', hidden)).toBeNull();
  });

  test('weight shows in the chosen unit', async () => {
    await renderRow(row('weight', 82.4), false, 'imperial');
    expect(screen.getByText('lb', hidden)).toBeTruthy();
  });

  test('steps at goal: grouped value, steps unit, check, goal hit in the label', async () => {
    await renderRow(row('steps', 12480, '2026-12-02'), true);
    expect(screen.getByText('12,480', hidden)).toBeTruthy();
    expect(screen.getByText('steps', hidden)).toBeTruthy();
    expect(screen.getByText('Yesterday', hidden)).toBeTruthy();
    expect(screen.getByTestId('goal-hit', hidden)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Steps, 12,480, goal hit, Yesterday.' })).toBeTruthy();
  });

  test('steps below goal: no check', async () => {
    await renderRow(row('steps', 6240), false);
    expect(screen.queryByTestId('goal-hit', hidden)).toBeNull();
  });
});
