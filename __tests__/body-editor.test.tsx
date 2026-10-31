import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { Alert } from 'react-native';

import { localDate } from '@/features/body/model';
import * as repository from '@/features/body/repository';
import type { BodyRecord } from '@/features/body/types';
import { useBodyEditor } from '@/features/body/useBodyEditor';
import { useBodyHistory } from '@/features/body/useBodyHistory';

jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));
jest.mock('@/features/body/repository');

const db = {} as SQLiteDatabase;
const repo = jest.mocked(repository);
let stored: BodyRecord | null;
let popup: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  stored = null;
  jest.mocked(useSQLiteContext).mockReturnValue(db);
  repo.getBodyRecord.mockImplementation(async () => stored);
  repo.getUnitSystem.mockResolvedValue('metric');
  repo.saveUnitSystem.mockResolvedValue(undefined);
  repo.saveBodyRecord.mockImplementation(async (_, record) => {
    stored =
      record.weightKg === null &&
      record.waistCm === null &&
      record.steps === null
        ? null
        : record;
  });
  popup = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => popup.mockRestore());

function choose(text: string) {
  const buttons = popup.mock.calls[popup.mock.calls.length - 1][2];
  const button = buttons.find((item: { text: string }) => item.text === text);
  expect(button).toBeDefined();
  button.onPress();
}

describe('body editor', () => {
  it('saves morning measurements then adds steps while retaining both', async () => {
    const { result } = await renderHook(useBodyEditor);
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(() => {
      result.current.edit('weight', '80.25');
      result.current.edit('waist', '90');
    });
    await act(async () => {
      expect(await result.current.save()).toBe(true);
    });
    await act(() => result.current.edit('steps', '8000'));
    await act(async () => {
      await result.current.save();
    });
    expect(stored).toEqual({
      date: localDate(),
      weightKg: 80.25,
      waistCm: 90,
      steps: 8000,
    });
    expect(result.current.dirty).toBe(false);
  });

  it.each(['Keep editing', 'Discard', 'Save'])(
    'handles %s in the navigation popup',
    async (choice) => {
      const { result } = await renderHook(useBodyEditor);
      await act(() => result.current.edit('steps', '100'));
      const leave = jest.fn();
      await act(() => result.current.requestChange(leave));
      expect(leave).not.toHaveBeenCalled();
      await act(() => choose(choice));
      if (choice === 'Keep editing') {
        expect(result.current.dirty).toBe(true);
        expect(leave).not.toHaveBeenCalled();
        expect(stored).toBeNull();
      } else {
        await waitFor(() => expect(leave).toHaveBeenCalledTimes(1));
        expect(result.current.dirty).toBe(false);
        expect(stored?.steps ?? null).toBe(choice === 'Save' ? 100 : null);
      }
    },
  );

  it('keeps edits and blocks navigation when a save fails, then allows retry', async () => {
    const { result } = await renderHook(useBodyEditor);
    await act(() => result.current.edit('steps', '0'));
    repo.saveBodyRecord.mockRejectedValueOnce(new Error('Disk full'));
    const leave = jest.fn();
    await act(() => result.current.requestChange(leave));
    await act(() => choose('Save'));
    expect(leave).not.toHaveBeenCalled();
    expect(result.current.draft.steps).toBe('0');
    expect(result.current.error).toContain('edits are still here');
    await act(async () => {
      expect(await result.current.save()).toBe(true);
    });
    expect(stored?.steps).toBe(0);
  });

  it('blocks navigation on invalid measurements without writing', async () => {
    const { result } = await renderHook(useBodyEditor);
    await act(() => result.current.edit('weight', '-1'));
    const leave = jest.fn();
    await act(() => result.current.requestChange(leave));
    await act(() => choose('Save'));
    expect(result.current.errors.weight).toBeDefined();
    expect(repo.saveBodyRecord).not.toHaveBeenCalled();
    expect(leave).not.toHaveBeenCalled();
  });

  it('confirms removing an entire day and supports canceling the deletion', async () => {
    stored = { date: localDate(), weightKg: null, waistCm: null, steps: 10 };
    const { result } = await renderHook(useBodyEditor);
    await act(() => result.current.edit('steps', ''));
    let pending!: Promise<boolean>;
    await act(() => {
      pending = result.current.save();
    });
    await act(() => choose('Keep editing'));
    expect(await pending).toBe(false);
    expect(stored?.steps).toBe(10);
    await act(() => {
      pending = result.current.save();
    });
    await act(() => choose('Delete record'));
    expect(await pending).toBe(true);
    expect(stored).toBeNull();
    expect(result.current.dirty).toBe(false);
  });

  it('removes an individual value without a confirmation popup', async () => {
    stored = { date: localDate(), weightKg: 80, waistCm: 90, steps: null };
    const { result } = await renderHook(useBodyEditor);
    await act(() => result.current.edit('weight', ''));
    await act(async () => {
      await result.current.save();
    });
    expect(stored?.weightKg).toBeNull();
    expect(stored?.waistCm).toBe(90);
    expect(popup).not.toHaveBeenCalled();
  });

  it('saves before switching units and reloads committed values without conversion drift', async () => {
    const { result } = await renderHook(useBodyEditor);
    await act(() => result.current.edit('weight', '80'));
    await act(() =>
      result.current.requestChange(() => {
        void result.current.switchUnit('imperial');
      }),
    );
    await act(() => choose('Save'));
    await waitFor(() => expect(result.current.unit).toBe('imperial'));
    expect(result.current.draft.weight).toBe('176.37');
    expect(stored?.weightKg).toBe(80);
    await act(() => result.current.edit('steps', '5'));
    await act(async () => {
      await result.current.save();
    });
    expect(stored?.weightKg).toBe(80);
  });

  it('recovers from a failed initial read', async () => {
    repo.getBodyRecord.mockRejectedValueOnce(new Error('Locked'));
    const { result } = await renderHook(useBodyEditor);
    expect(result.current.loadError).toBe(true);
    await act(async () => {
      await result.current.load(result.current.date);
    });
    expect(result.current.loadError).toBe(false);
    expect(result.current.draft).toEqual({ weight: '', waist: '', steps: '' });
  });
});

describe('body history', () => {
  it('includes gaps and loads older dates in batches', async () => {
    repo.getEarliestBodyDate.mockResolvedValue('2026-01-01');
    repo.getBodyRange.mockResolvedValue([
      { date: '2026-03-01', weightKg: 80, waistCm: null, steps: null },
    ]);
    const { result } = await renderHook(() => useBodyHistory('2026-03-01', 0));
    expect(result.current.dates).toHaveLength(30);
    expect(result.current.byDate.has('2026-02-28')).toBe(false);
    await act(() => result.current.loadMore());
    expect(result.current.dates).toHaveLength(60);
    expect(result.current.hasMore).toBe(false);
  });

  it('recovers after a history read failure', async () => {
    repo.getEarliestBodyDate
      .mockRejectedValueOnce(new Error('Locked'))
      .mockResolvedValue(null);
    repo.getBodyRange.mockResolvedValue([]);
    const { result } = await renderHook(() => useBodyHistory(localDate(), 0));
    expect(result.current.error).toBe(true);
    await act(() => result.current.retry());
    expect(result.current.error).toBe(false);
    expect(result.current.dates).toEqual([]);
  });
});
