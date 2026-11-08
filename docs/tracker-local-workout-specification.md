# Tracker local workout specification

Status: product and engine specification. Body tracking, Home charts, and the exercise library are implemented. The current routine-management phase adds saved empty routines and folder organization; exercise programming, active workouts, timers, history, and backups remain future work.

This document adapts the workout and exercise workflows researched in [the Hevy analysis](rea-output.md) to [Tracker's goal](../goal.md). **[H]** marks behavior documented by Hevy and linked below. **[T]** marks a Tracker decision. Neither label claims access to Hevy's private app code or database. The source analysis's published API shapes are evidence about Hevy's external contract, not an interface for Tracker.

## Current phase: routine management (approved November 2026)

This section defines the current implementation boundary and overrides older conflicting workflow requirements below. Empty named routines are permanently valid saved records. Future Start validation, rather than Save, requires an exercise with a valid planned set. No exercise editor, session engine, timer, workout statistics, or backup flow is included in this phase.

- Keep Today, Workout, and History as visible tabs. Exercises opens from Workout's Explore action. Workout retains its centered title and disabled Start Empty Workout button, then Routines with folder-plus and Organize, New Routine / Explore, and the grouped routine list.
- New Routine opens a labeled name dialog with Cancel and Save. Trim surrounding whitespace, reject blanks, allow duplicate names, commit before opening detail, and append to the permanent first My Routines group while expanding it. Folder-plus uses the same naming rules and creates an expanded, visible group even when empty. Custom folders follow creation order.
- Group headers contain an expand/collapse arrow, name, and routine count. Cards contain title and three-dot control, a compact exercise preview (currently "No exercises yet"), and disabled Start Routine. Future long previews truncate with an ellipsis. Card navigation, menu presses, and dragging are separate interactions.
- The routine bottom sheet has the selected name and exactly Duplicate Routine, Edit Routine, and Delete Routine. Duplicate creates a fresh identity named "Name (Copy)" immediately below its source in the same group and stays on the list. Edit opens a prefilled rename dialog. Delete requires confirmation naming the routine and preserves its group.
- The root-stack routine page has a fixed Back / centered Routine / three-dot navigation row, with the routine's name below in scrollable content, followed by disabled Start Routine. Use a compact Exercises heading with a text-only Edit Routine action and "No exercises yet". The three-dot menu offers Duplicate Routine, Edit Routine, and confirmed Delete Routine; duplication keeps the original detail open and deletion returns to Workout. Both edit actions share the current rename dialog; exercise programming remains deferred. Preserve Tracker's colors and themes; the reference images establish hierarchy only, with no creator/sharing, graph, or statistics in this phase. Returning preserves list position and expansion. Missing/deleted routine IDs show an unavailable state and return action. Future exercise image/name, rest, and planned-set sections are deferred.
- Custom folder menus offer Rename and confirmed Delete. Deletion appends the folder's routines to My Routines in their relative order and expands it. My Routines cannot be renamed or deleted. Folder reordering is deferred.
- Long-press dragging supports within/between-group ordering, empty destinations, insertion feedback, and edge scrolling. Hovering a collapsed group for 600 ms expands it temporarily. Successful drops persist destination expansion; cancellation/interruption restores the prior arrangement and expansion states.
- Organize mode disables dragging and exposes Move Up, Move Down, and Move to Folder. Folder selection appends to its destination. Each action commits immediately; Done exits the mode.
- Persist names, membership, contiguous positions, and group expansion in SQLite. Moves update both affected groups atomically; failures restore committed UI and offer recovery. Prevent repeated submissions and serialize local writes. Use one virtualized list, bulk reads, and no per-frame database writes or whole-list React updates during drag.
- Validate with real SQLite and component tests, lint, typecheck, and independent review. Cover CRUD, cancel/validation/failure paths, migration preservation, relaunch persistence, rapid writes, all move targets/cancellation, accessibility, themes, narrow layout, and large text. No emulator. Physical-device gesture quality must be reported separately if unavailable.

## 1. Product boundary

**[T] Tracker is one person's data on one phone installation.** It has no login, user records, account switching, backend, sync queue, remote catalog, telemetry, or runtime API requests. Anyone who builds the app gets their own independent, initially empty personal records and the same bundled exercise catalog. All workout features must work with airplane mode enabled on the first launch and thereafter. Development tools and app distribution are outside this runtime guarantee.

The product areas remain Home, Body, Workouts, and Exercises, presented through Today, Workout, and History tabs with Exercises in the root stack. Keep Body's existing weight, waist, steps, and unit preferences. Body weight is never inferred as exercise load. Workout and exercise features described below extend the existing app; they do not rewrite historical Body records.

```text
Bundled catalog + local custom exercises
                   │
                   ▼
Routine folder → routine → ordered exercise occurrences → target sets
                       │ Start: durable snapshot
                       ▼
            active workout → completed set → rest timer
                       │ Save
                       ▼
       completed history → Previous / exercise detail / Home

UI commands → ordered local writes → tracker.db (SQLite)
Local photo copies → private app files
Manual export/import ↔ user-selected backup file
Rest deadline → local OS notification adapter
```

The SQLite database is authoritative. UI state may update optimistically, but Save and set completion are successful only after a local transaction commits. A mounted screen or a JavaScript interval is never the sole copy of a workout or timer.

| Surface              | Primary job                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| Workouts tab         | List folders and routines; create, duplicate, edit, delete, start, or resume                                    |
| Routine builder      | Name and organize a routine; select/reorder exercises; set targets, notes, supersets, and rest                  |
| Active workout       | Log actuals and RPE, inspect Previous, complete sets, control rest, and finish or discard                       |
| Finish review        | Inspect completed performance, correct title/date/duration, and Save                                            |
| Exercises tab/detail | Browse bundled and custom movements, create/edit custom entries, and inspect instructions, records, and history |
| Settings             | Choose Previous scope and workout preferences; export or restore a backup                                       |

## 2. Bundled exercise library and custom exercises

### Catalog

**[T]** Ship at least 400 built-in exercise definitions in the app package, with broad coverage of Hevy's documented muscle, equipment, and tracking categories. This is comparable breadth, not a promise of identical Hevy entries. Use original or properly licensed names, descriptions, instructions, and static images; do not package Hevy's proprietary animations or fetch assets at runtime. Each built-in definition has a stable ID, name, equipment, one primary muscle, zero or more secondary muscles, tracking mode, written instructions, and a bundled image reference. There is no animation or video requirement.

The packaged catalog is seeded or indexed locally on database initialization. Catalog version upgrades may add or revise definitions without changing stable IDs, custom exercises, saved routines, or history. If a built-in definition must be retired, hide it from new selection but retain its identity for existing references. The app must be usable even if a particular image fails to decode: show the exercise name and written details.

The Exercises tab and shared Add Exercise picker read local data only. They provide text search, equipment and muscle filters (including secondary muscles), recent and custom sections, and a deterministic name/ID sort for remaining matches. Selection can contain multiple exercises in order and commits to the calling routine or session only on confirmation. A no-results state offers Create Custom Exercise and preserves the search when returning.

### Custom exercise lifecycle

**[H]** Hevy supports creating, editing, and duplicating custom exercises, with equipment, muscles, tracking type, and optional media. [Hevy exercise library](https://help.hevyapp.com/hc/en-us/articles/35688251991575-Hevy-Exercise-Library-400-Exercises-and-Custom-Exercises) · [Custom exercise editing](https://help.hevyapp.com/hc/en-us/articles/34264544382615-How-to-Create-Edit-and-Duplicate-Custom-Exercises-in-Hevy).

**[T]** A custom exercise requires a name, equipment choice, tracking mode, and one primary muscle; secondary muscles and written instructions are optional. It starts with no photo and uses a text fallback. The person may choose a phone photo later. Tracker makes one compressed, resized copy in private app storage, records its relative path in SQLite, and lets the person replace or remove it. Photos are never uploaded. If copying fails, the text exercise remains usable and Save reports the photo error. Do not retain unused old photo copies after a successful replacement, subject to history/backup references.

Editing changes the definition used for future selection, while saved workouts keep their own name/type snapshots. Tracking mode is immutable after the exercise is first saved; Duplicate creates a fresh ID and no inherited performance history. Deleting a custom exercise archives it: it disappears from new picker results, stays in existing routines until replaced, and remains readable in past sessions and exercise history. No subscription or count limit applies.

### Tracking modes and set values

The mode controls visible inputs and validation; irrelevant metrics stay null. Use canonical kilograms, meters, and integer seconds in storage, converting only for display. `0` external weight is allowed where a mode has a weight field; completed reps, distance, and duration must be positive.

| Mode                   | Values required to complete a set | Volume rule                                          |
| ---------------------- | --------------------------------- | ---------------------------------------------------- |
| External weight + reps | Weight, reps                      | Weight × reps                                        |
| Bodyweight reps        | Reps                              | No volume; never use Body weight                     |
| Weighted bodyweight    | Added external weight, reps       | Added weight × reps only                             |
| Assisted bodyweight    | Assistance amount, reps           | No volume; retain assistance for performance history |
| Duration               | Duration                          | No volume                                            |
| Weight + duration      | Weight, duration                  | No volume because there is no rep count              |
| Distance + duration    | Distance, duration                | No volume                                            |
| Weight + distance      | Weight, distance                  | No volume because there is no rep count              |

Optional RPE is available for repetition-based modes. Use the choices `6`, `7`, `7.5`, `8`, `8.5`, `9`, `9.5`, and `10`; null means unrecorded. Heaviest weight means the maximum **entered external load** on a completed set, never a Body measurement. For assisted work, report the assistance separately rather than treating it as lifted weight.

## 3. Local data model

These are logical tables for future SQLite migrations, not Hevy tables. User-created IDs are stable text UUIDs; packaged exercise IDs are stable catalog keys. Store instants as UTC epoch milliseconds and dates such as Body's daily entries as local calendar dates. All list order is explicit and contiguous within its parent; position is not identity. Foreign keys are enabled. Append migrations to `src/db/migrations/index.ts` rather than changing a released migration.

| Entity                 | Required data and relationship                                                                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_exercises`    | Stable bundled ID, catalog version, name, equipment, mode, instructions, static asset key, archived flag; read-only to the person                                                                        |
| `custom_exercises`     | UUID, name, equipment, mode, instructions, nullable local photo path, archived flag, timestamps                                                                                                          |
| `exercise_muscles`     | Exercise ID, muscle code, primary/secondary role; exactly one primary and no duplicate secondary                                                                                                         |
| `exercise_preferences` | Exercise ID, optional unit preference, manual rest seconds and whether manually set                                                                                                                      |
| `exercise_notes`       | Exercise ID, ordered persistent notes shown whenever that exercise is used                                                                                                                               |
| `routine_folders`      | UUID, name, order, expanded flag, timestamps                                                                                                                                                             |
| `routines`             | UUID, nullable folder ID, name, order within group, local revision, created/updated timestamps, archived flag; notes in the future builder                                                               |
| `routine_exercises`    | UUID occurrence ID, routine ID, exercise ID, order, rest seconds, notes, nullable superset group                                                                                                         |
| `routine_sets`         | UUID, occurrence ID, order, set type, target weight/reps or inclusive rep range, optional duration/distance targets                                                                                      |
| `routine_drafts`       | UUID, optional routine ID and base revision, versioned draft state, updated timestamp                                                                                                                    |
| `workout_sessions`     | UUID, optional source routine ID/revision and immutable routine snapshot, title, start/end, active/paused/finishing/completed/discarded state, pause totals, optional corrected duration, local revision |
| `session_exercises`    | UUID occurrence ID, session ID, exercise ID, nullable source occurrence ID, order, snapshotted name/mode, rest, notes, superset group                                                                    |
| `workout_sets`         | UUID, session occurrence ID, nullable source target-set ID, order/type, actual metrics, completion state/time, target snapshot and rest allowance snapshot                                               |
| `set_input_drafts`     | Set ID and field, raw text, validation state, updated time; keeps incomplete numeric input recoverable                                                                                                   |
| `rest_timers`          | Session/source set, generation, state, start/deadline, allowance/adjustment, OS notification identity and status                                                                                         |
| `inline_set_timers`    | Set ID, stopped/running/paused state, accumulated time and running anchor                                                                                                                                |
| `workout_preferences`  | Default rest, Previous scope (`any_workout` by default), RPE visibility and other local workout settings                                                                                                 |

The current routine phase also stores My Routines expansion in a singleton `routine_preferences` row; custom-folder expansion lives on `routine_folders`. My Routines is the virtual group with a null folder ID.

An exercise ID resolves against either bundled or custom definitions; never identify a movement by name. An exercise may occur twice in one routine, so `routine_exercises` and `session_exercises` need their own IDs. Source child IDs in a session are historical lineage, not cascading foreign keys to mutable routine children. Saved sessions retain the name, mode, targets, and structure seen when they started. Editing a routine or custom exercise later never rewrites that history.

Exactly one active, paused, or finishing session may exist on this installation. There is at most one running rest countdown per session. A completed session has an end time and at least one valid, explicitly completed set. Unchecked inputs and discarded sessions are not performed history. Body's existing tables remain in the same database and are included in backup.

## 4. Routine and workout workflows

### Build and edit a routine

**[H]** Hevy's documented builder supports naming, folders, multiple exercise selection, reordering, replacement, rep ranges, sets, rest, and supersets. [Routine guide](https://help.hevyapp.com/hc/en-us/articles/34953606698903-Build-a-Workout-Program-Create-Organize-Routines) · [Exercise programming](https://www.hevyapp.com/features/exercise-programming-options/).

**[T]** The Workouts tab lists folders and routines, with create, duplicate, edit, delete, and eventually start actions. A routine needs only a nonblank name to Save; empty routines remain valid. Start requires at least one exercise with one valid planned set. The future content builder uses durable local drafts; writes are serialized so fast edits and reorders cannot restore an older state. Leaving that builder preserves the draft; explicit Discard removes it without changing a saved routine. Current name dialogs commit directly and Cancel makes no change.

Adding exercises gives each selected occurrence a new ID. Initialize planned rows from the last completed performance for that exercise when available, otherwise one blank normal set; targets remain editable. Each set may have its own target weight and either a single target rep count or a complete `min ≤ max` range. Target reps are guidance, never actual reps. Rest resolves from an existing occurrence, then a manual per-exercise preference, then the global default; `0` disables rest. Reordering preserves occurrence and set IDs. Replacing an exercise clears incompatible metrics. Provide a non-drag Move Up/Down action for accessibility.

### Start and resume

Start Routine makes a transactionally saved session snapshot before opening the active screen. Copy the source routine's ordered exercise occurrences and target sets to new session IDs; retain source lineage and the full source snapshot. Prefill numeric inputs from single target values, leave range targets as guidance, and mark every set unchecked. Previous values are fetched separately and never overwrite entered values. A repeated Start tap cannot create a second session. If a session already exists, offer Resume or an explicit Finish/Discard path.

Keep Hevy-style Start Empty Workout and Copy Past Workout entry paths. An empty workout gains exercises through the same picker; it has no source routine to update. Copying a past workout creates fresh session IDs and unchecked sets, while keeping the original historical session unchanged.

### Log sets and rest

The active screen shows elapsed duration, completed set count, total volume, all exercises and rows, and a Previous column. The person can change actual weight/reps or the mode's other metrics, add/remove/reorder sets and exercises, replace exercises, change rest, and add session notes. Raw field text is saved in ordered local writes, including incomplete text such as an empty field or decimal separator. A failed write must show an unsaved state and retry action; it must not claim durable completion.

A set becomes performed only when its Complete control is pressed with valid actual values. Complete flushes pending field writes and atomically saves metrics, completion time, derived totals, and any new rest-timer state. Editing a completed valid set updates totals without starting rest again. Unchecking reverses completion and cancels its rest timer only if that set still owns the current timer generation. Duplicate commands/taps must not add duplicate sets or timers.

**[H]** Hevy starts configured rest after a completed set, allows `+15`/`-15` second adjustments, and suppresses rest before a dropset. [Rest-timer guide](https://help.hevyapp.com/hc/en-us/articles/35385404949143-Rest-Timer-Default-Rest-Timer-How-to-Add-Adjust-Volume-and-Sound) · [Routine guide](https://help.hevyapp.com/hc/en-us/articles/34953606698903-Build-a-Workout-Program-Create-Organize-Routines).

**[T]** One rest timer runs per session; a newer eligible completion replaces the prior timer and cancels its reminder. A next set marked dropset suppresses rest, including within a superset's execution order. The stored deadline and generation are truth; the UI derives remaining time from them. `+15`/`-15`, Skip, natural expiry, Finish, and Discard update local state and reconcile the local notification. On expiry, request the short local sound from the OS adapter. Notification denial, device silence, battery restrictions, or force-stop can prevent an audible alert; reopening the app must still show the correct expired state.

Overall workout elapsed time, rest countdown, and an optional duration-set stopwatch are independent. Pausing the overall workout does not pause rest. Backgrounding alone pauses none of them. Persist anchors rather than accumulating time with a running JavaScript loop. On relaunch or foreground return, recover the last committed session, input drafts, and deadlines; reconcile any still-valid OS reminder. A changed device clock may make elapsed duration an estimate, so permit a duration correction at Finish.

### Previous and exercise history

**[H]** Hevy's Previous column can show the last exercise performance from Any workout or Same routine, and tapping a value can copy it into current inputs. [Previous values setting](https://help.hevyapp.com/hc/en-us/articles/34105442929943-Previous-Workout-Values-Vs-Routine-Values-How-to-Adjust-in-Settings) · [Previous column](https://www.hevyapp.com/features/track-exercises/).

**[T]** The setting defaults to `any_workout` and affects display only. `same_routine` requires a current routine and shows an empty Previous cell if that routine has no earlier completed performance; it does not silently fall back to another routine. For either scope, choose the most recent eligible completed session containing the exercise before the current session began, then retrieve its full completed set collection. Match rows by source set lineage when compatible, otherwise by set type and ordinal. Extra current rows remain blank; never repeat an older value or combine rows from several sessions. Tapping Previous copies the selected metrics but leaves the set unchecked.

Exercise detail shows name, muscles, equipment, instructions, image or text fallback, all saved sessions for that exercise across routines, dates/routine names, and actual set values. Its local statistics include heaviest entered external weight, best loaded set/session volume, most reps in a set, total reps, and a 3-month/year/all-time trend for applicable metrics. For external weight + reps, a one-rep completed set is a true 1RM; projected 1RM is the maximum `weight × (1 + reps / 30)` from completed 2–10-rep sets. Bodyweight, assisted, timed, and distance modes have no estimated 1RM. Opening detail during a live workout cannot destroy its state. A new custom exercise or duplicate begins with empty history even if its name matches another movement.

Completed workout history supports opening, correcting, and deleting a saved session. A historical correction changes that session and its derived history/Home statistics, but never silently edits the current routine. Previous and exercise detail are recalculated from the local database after either action; deletion requires confirmation.

### Finish and Save

Finish opens a review/summary with duration, volume, completed set count, exercises, and actual values for completed sets. The person may correct workout title, date/time, and duration before Save. Back returns to the active session; Discard abandons the session without saving performance or changing a routine. Save requires at least one valid completed set and warns about unchecked rows. Only completed sets contribute to history and totals.

**[T]** Saving a routine-based workout automatically applies its intentional exercise/set additions, removals, replacements, reordering, and rest changes to the original routine. It also updates matching set target weights from completed sets, including those with target rep ranges; it preserves each range's minimum and maximum and never replaces it with actual reps. Unchecked planned slots are not interpreted as deletions. Match existing children by source IDs, not array index. A normal Save commits the completed workout and routine revision together in one SQLite transaction. If the source routine has independently changed since Start, preserve the completed session and require a visible review before applying the conflicting routine change; never silently overwrite newer routine edits.

Total workout volume is the sum of the table's applicable per-set values for completed sets only. Home's latest-workout card shows routine/session name, date, duration, total volume, and up to three exercises. Rank exercises with positive volume by their session volume, breaking ties by workout order; fill any remaining places with other performed exercises in workout order. Reps-only and timed exercises display their actual metrics rather than an invented weight volume.

## 5. Manual backup and restore

**[T]** Settings offers Export Backup and Restore Backup. Export writes one versioned local package to a file location chosen by the person; it includes a consistent SQLite snapshot of Body records, preferences, routines, drafts, active and completed workouts, custom exercise definitions, and all referenced custom photos. Bundled catalog data and bundled images are omitted because they ship with the app. Include a manifest with format version, app schema version, file inventory, and checksums. Never copy an inconsistent live SQLite file while writes are in progress.

Restore first validates the package version, checksums, database integrity, catalog references, and photo inventory in a temporary local area. Show that restoring will **replace all current Tracker data**, then require confirmation. Replace the dataset only after validation, keep the prior data recoverable until the replacement succeeds, reopen the database, and reconcile active timers and reminders. On failure, keep the pre-restore data. Import does not merge two datasets. The app makes no server request for backup or restore; the person controls the chosen file and its storage location.

## 6. Acceptance scenarios

1. Install and launch in airplane mode: browse and filter at least 400 bundled exercises; every entry has text details and a static local image or a readable fallback. Creating a custom exercise requires no connection.
2. Add a custom exercise without a photo, then attach, replace, and remove a phone photo. The exercise remains usable throughout, and an export/restore round trip retains the current photo when one exists.
3. Build a foldered routine with multiple exercises, rep ranges, set types, supersets, notes, and rest times. Reorder it, restart before Save, and recover the same draft and stable child identities.
4. Start a routine, enter actuals, complete a set, kill/relaunch after commit, and recover the same session, completed row, duration, and remaining/expired rest deadline. No duplicate session or sound event is created.
5. Complete two sets quickly, adjust rest by 15 seconds, and verify only the latest timer generation can alert. A next dropset suppresses rest. Denied notifications do not affect saved set data.
6. Save a workout after adding/replacing/removing sets or exercises. The saved routine reflects intentional structure and completed working weights; rep ranges remain targets. The saved workout remains unchanged after later routine edits.
7. With the same exercise in two routines, switch Previous between Any workout and Same routine. Verify the selected prior session changes, current typed values do not, and an extra fifth set has an empty Previous cell.
8. For unweighted or assisted bodyweight, record reps without using Body weight or contributing volume. For 10 kg added weight and 8 weighted-bodyweight reps, count 80 kg volume. Timed and distance sets retain their metrics without invented volume.
9. Delete a custom exercise that appears in a routine. New pickers hide it, the existing routine can still start, and old workout history resolves it. Duplicate the exercise and verify the duplicate begins with no history.
10. With a latest workout mixing loaded and reps-only exercises, Home lists positive-volume exercises first and fills remaining top-three places in workout order.
11. Export and restore a complete backup over existing data. Confirmation is required; successful restore replaces Body/workout data and photos, while a corrupt or unsupported package leaves the current data intact.
12. Review the release runtime for network calls: catalog, images, exercise creation, workout logging, history, and backup/restore work without sending any request to a server.

## Source and implementation notes

The linked Hevy pages establish user-visible examples, not their native persistence or crash guarantees. The detailed local schema, timer rules, history alignment, automatic routine propagation, volume policy, and backup contract above are Tracker decisions. Implement screens through Expo Router with non-route components and repositories outside `src/app/`; keep SQL out of UI components. Before UI work, follow the project-local `tracker-design` skill. Before code using Expo or React Native APIs, verify the installed Expo SDK and its matching official documentation as required by `AGENTS.md`.
