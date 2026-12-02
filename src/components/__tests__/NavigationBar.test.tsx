import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import { migrateDbIfNeeded } from '@/db/migrations';
import { createTestDb } from '@/db/test-db';
import { renderApp } from '@/test-utils/renderApp';

let mockDb: SQLiteDatabase;
jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => mockDb,
  SQLiteProvider: ({ children }: { children: unknown }) => children,
}));

beforeEach(async () => {
  mockDb = createTestDb();
  await migrateDbIfNeeded(mockDb);
});

describe('tab layout', () => {
  test('renders both destinations and switches between them', async () => {
    await renderApp();
    expect(await screen.findByText('Log your first weight')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Dashboard' }).props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(screen.getByRole('tab', { name: 'Settings' }));
    expect(await screen.findByRole('header', { name: 'Appearance' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Settings' }).props.accessibilityState).toMatchObject({ selected: true });
  });

  test('the bar is hidden from TalkBack while a sheet is open', async () => {
    await renderApp();
    await fireEvent.press(await screen.findByRole('button', { name: "Log today's weight" }));
    // Hidden elements drop out of role queries.
    expect(screen.getByRole('tab', { name: 'Dashboard', hidden: true })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Dashboard' })).toBeNull();
  });
});
