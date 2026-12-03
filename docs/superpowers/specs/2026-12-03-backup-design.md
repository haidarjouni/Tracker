# Backup: export / import with a celebration (design)

## Intent

The user tracks weight, waist and steps over years and must never lose that history. Backup is a manual copy of all data and settings into one JSON file in a folder the user picks (for example Download or a Google Drive folder), and a way to bring that file back. Every successful export is rewarded with a full-screen celebration, so backing up feels good and gets repeated.

It covers all three cases: a new phone or reinstall (empty app, restore everything), a safety copy after a loss, and combining entries from two devices.

## Goals

- Export all measurements (weight, waist, steps) and the user's settings to one dated JSON file in a remembered folder.
- Import such a file, merging it into what is on the phone, after a confirm dialog that shows what will happen.
- A full-screen confetti celebration after every successful export.

## Non-goals

- Share sheet export, cloud sync, accounts, automatic or scheduled backups, reminders, a "last backup" line.
- Undo after import.
- CSV or any other format.

## Anti-goals (failure even if it works)

- An import that leaves the database half written, or changes anything when the file is bad.
- An export that silently writes nowhere (folder lost) while showing the celebration.
- A file that later versions of Tracker cannot read (the `version` field must be kept).

## Constraints

- Expo SDK 58, Android only. `expo-file-system` 58.0.16 is installed. No new native library, no rebuild.
- Plain `expo-sqlite`. All DB functions take the `SQLiteDatabase` as the first argument. Stored values are metric.
- Validation ranges are the ones `upsertMeasurement` uses: weight 20-400 kg, waist 30-250 cm, steps whole 0-100,000, dates `YYYY-MM-DD`.
- Tests cover only pure logic, the DB layer, and single components. No screen or whole-app tests. The user checks screens by hand.
- The Backup section is appended below Goal in Settings (`design/pages/settings.md` §55). It must not restructure the screen.

## Approaches

**Export target**
- **Remembered folder (picked by the user):** Android folder picker once, URI stored, later exports go straight there. No new library.
- Share sheet (the v1 spec's plan): one more step every time, and easy to end up with the file still only on the phone.
- Both: more UI for no clear gain.

**Confetti**
- **One Skia `Canvas` (picked):** about 80 pieces driven by one Reanimated clock on the UI thread. Skia is already used for the theme reveal. No new dependency.
- Reanimated `Animated.View`s: fewer pieces before frames drop.
- A confetti library: new dependency, older Animated API, less control over the brand look.

**Import mode**
- **Merge (picked, as in the v1 spec):** upsert by `(type, date)`, the file wins on the same day, and phone entries that are not in the file are kept. This suits all three use cases.
- Wipe and restore: loses entries made on the phone that are not in the file.

## Decisions

### File

```json
{
  "version": 1,
  "exportedAt": "2026-12-03T18:20:11.000Z",
  "measurements": [{ "type": "weight", "date": "2026-12-03", "value": 82.4 }],
  "settings": { "units": "metric", "theme": "dark", "goal_direction": "lose", "target_weight_kg": "78" }
}
```

- Name: `tracker-backup-YYYY-MM-DD.json` (local date). Each export makes a new dated file. An export on the same day replaces that day's file.
- Exported settings keys, a fixed whitelist: `units`, `theme`, `goal_direction`, `target_weight_kg`, `target_waist_cm`, `target_steps`. Values are always strings, as stored. Export writes only stored values that pass the import rules below (the goal only as a valid pair), so every export can be imported again. *(Builder's call.)*
- An empty `measurements` array is valid (a fresh install with settings only); the dialog then shows 0 entries. *(Builder's call.)*
- `backup_folder_uri` is device-only. It is never exported and never imported.

### Export flow

1. Tap "Export data". If no folder is stored, the folder picker opens first. Cancel means nothing happens.
2. Build the file, delete any file with the same name in the folder, create the new file, write it. If the write fails after the delete, only that day's earlier copy is lost: older dated files stay and the data is still in the app. No temp-file swap. *(Builder's call.)*
3. On success, show the full-screen celebration.
4. Folder lost means `directory.exists` is false, checked before writing: show a snackbar, then open the folder picker again. No celebration.
5. Any other failure (including a throw during the write): show an error snackbar; the folder stays; the user can change it from the Backup folder row. No celebration. *(Builder's call.)*

### Import flow

1. Tap "Import data". The file picker opens for `application/json`. Cancel means nothing happens.
2. Read and validate the whole file. If the file is bad, show a message that says why, and change nothing.
3. Show a confirm dialog. Title: "Import backup?". Body: the date the file was made, the count of entries per type, how many days already logged will be replaced by the file's values, and the line "Your theme, units and goal will be replaced too." Buttons: Cancel / Import. The dialog is `busy` while the import runs.
4. Import in one transaction: upsert every measurement, and overwrite the whitelisted settings. "Overwrite" means a true restore: whitelisted keys missing from the file are deleted, so a file without a goal clears the goal.
5. Afterwards: theme and units apply at once (no circular reveal), `usePreferences` reloads and `useTrackerData().reload()` runs, and TalkBack announces the result (the celebration headline takes focus). The same full-screen celebration then plays (user decision 2026-12-03, replacing the earlier no-celebration rule): "Data restored!", "Your progress is back.", counts from the file, "Nice!".

### Validation (the trust boundary)

Reject the whole file, and change nothing, when any of these is true:

- The file is larger than 5 MB, checked before parsing. (Ten years of data is about 0.3 MB.)
- It is not JSON.
- It is not a Tracker backup: the top-level shape is wrong, or a type is wrong.
- `version` is greater than 1: the file was made by a newer Tracker.
- Any measurement is out of range, has a bad date, is a non-integer step count, has an unknown type, or repeats a `(type, date)` pair.
- A setting value is not a string, or the goal has only one of `goal_direction` / `target_weight_kg`.
- Any setting is invalid: units not `metric` or `imperial`; theme not `system`, `light` or `dark`; direction not `lose`, `gain` or `maintain`; `target_weight_kg` outside 20-400; `target_waist_cm` outside 30-250; `target_steps` not a whole number 1-100,000 (same rules as `saveTargetWaist` / `saveTargetSteps`).

Unknown extra keys are ignored. Parsing must be safe against `__proto__` and similar keys: use plain checks, never merge the parsed object into app state.

### UI

Settings gets a new section, "Backup", below Goal:

```
BACKUP
Export data                         ›
Saves a copy to your folder
Import data                         ›
Restore from a backup file
Backup folder           Download    ›
```

The Backup folder row shows the folder's name, or "Not set". Tapping it opens the folder picker.

### Celebration

It appears after every successful export and every successful import (import copy: design/pages/settings.md §14.9):

- A full-screen overlay through `<Overlay modal>`.
- A check circle springs in.
- A Skia confetti burst from the centre in brand colours.
- The headline "Data backed up!" with the line "Your progress is safe."
- Counts per type that tick up, for example "365 weigh-ins · 52 waist · 340 step days".
- A "Nice!" button.
- Back or "Nice!" closes it. With reduced motion there is no confetti, only a fade.
- TalkBack announces the result.

DESIGN.md §2 ("green never for success toasts") and §5.13 ("snackbar never a success toast") still apply everywhere else. This celebration is a named one-off exception, recorded in DESIGN.md.

## Verified API (expo-file-system 58.0.16, from the .d.ts and Kotlin source)

- `Directory.pickDirectoryAsync(initialUri?) => Promise<Directory>`. It throws on cancel and takes a persistable URI permission.
- `new Directory(uri)`, `.exists`, `.name`, `.list()`, `.createFile(name, 'application/json')`. `file.delete()` is sync. `await file.write(text)`. `File.create()` does not work on `content://` URIs.
- `File.pickFileAsync({ mimeTypes: 'application/json' }) => { result, canceled }`. Also wrap it in try/catch. `await file.text()`. Some pickers ignore the mime filter, so validate the content anyway.
- **To check on the phone:** the folder permission survives an app restart; what `.name` shows; what happens when a file with the same name is created (we delete first anyway).

## Left to the builder

- Module boundaries:
  - `src/db/backup.ts`: build, parse and validate, preview, apply, file name.
  - `src/features/backup/files.ts`: folder and file I/O.
  - `src/features/backup/BackupCelebration.tsx`.
  - A pure helper for the dialog text.
- Exact copy, motion timings, confetti look, and the error messages come from the designer's spec. A `ui-ux-designer` step writes it into `design/pages/settings.md` (Backup section, import dialog, errors, celebration) and adds the DESIGN.md exception **before** any implementer starts; the user approves it.
- How the import triggers a reload in `PreferencesProvider` (a new `reload()`) and `TrackerDataProvider`.

## Risks

- Waist and steps settings rows are not built yet; a later feature adds them in its own section, so the Backup section must stay last.
- Folder permission persistence is unverified until tried on the phone. The fallback is that the picker opens again.
