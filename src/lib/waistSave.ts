import type { Entry } from './stats';
import { waistPrompt } from './waist';

// The waist rows after a save, predicted before the reload: the saved row replaces its date and, for a
// move, the row at `movedFrom`. Date ASC, like the data layer.
export function waistAfterSave(before: Entry[], row: Entry, movedFrom?: string): Entry[] {
  return [...before.filter((e) => e.date !== row.date && e.date !== movedFrom), row].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  );
}

// What a change does to the dashboard (dashboard.md W7). `land`: the latest point is new (a new date or a new
// value), so the now-dot lands; an older row becoming latest (delete, a move back) is not new.
// `promptChanged`: the prompt appears, leaves or changes its text.
export function waistChangeEffect(before: Entry[], after: Entry[], today: string): { land: boolean; promptChanged: boolean } {
  const latest = after.at(-1);
  const land = !!latest && !before.some((e) => e.date === latest.date && e.value === latest.value);
  const promptChanged = JSON.stringify(waistPrompt(before, today)) !== JSON.stringify(waistPrompt(after, today));
  return { land, promptChanged };
}
