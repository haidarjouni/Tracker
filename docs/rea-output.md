# Workout Engine Specification

Target: [Hevy](https://www.hevyapp.com/) · Research date: 2026-11-06 · Deliverable: architecture and behavior specification only.

## Evidence boundary and reading guide

This document reconstructs Hevy's documented user workflows and specifies a concrete engine for Tracker to reproduce them. It does **not** claim access to Hevy's private database, native source code, mobile traffic, or production infrastructure. No signed-in account, APK/IPA, device runtime, or crash-recovery experiment was available. The supplied website identifies the product; its marketing frontend is not the mobile workout engine.

Evidence labels used throughout:

- **[H] Documented Hevy behavior:** supported by linked first-party product/help pages; not independently reproduced on a native device.
- **[API] Published Hevy contract:** fields/endpoints recovered from Hevy's public OpenAPI definition. A published schema establishes an external contract, not its internal implementation or mobile API.
- **[R] Reconstruction decision:** a proposed, explicit design for Tracker. Unless labeled [H] or [API], all schema, transaction, state-machine, query, synchronization, and component details below are [R].
- **[U] Unknown:** evidence is insufficient to describe Hevy's implementation or exact behavior.

REA performed two read-only browser scenarios in an isolated, temporary Chrome profile: navigation/wait at the API documentation, then navigation/wait at its observed Swagger initializer URL. It made no authenticated API calls and created no Hevy data. Both scenarios reported `terminated-owned-process` cleanup. Relevant evidence retained in this investigation:

| Evidence                                                              | What it establishes                                                                                                  | Limits                                                             |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `ev_c69b2a338b44f7e0e5e6f5189035e93f4e57c5a6f8a8d1b5cc4f9b170a2070ee` | Documentation and `/docs/swagger-ui-init.js` returned HTTP 200 during the scenario                                   | Request metadata only; no mobile execution                         |
| `ev_5206c4a6d453c5837a6f574d0912ed5d82808c3c7417bc1b4ab45c8b70ed18ef` | Initializer response body and rendered DOM retained; embedded OpenAPI 3.0.0 definition, reported API version `0.0.1` | Contract text, not server conformance tests; no app-build identity |

The retained rendered DOM was 88,317 bytes, SHA-256 `7960a819ac36a526ecb65f422e22a0d3f04ac4f6becef6c7a452326dacf010ec`. This digest identifies the captured DOM, not the wire response or mobile binary. Contract references can be revisited at [API documentation](https://api.hevyapp.com/docs/) and its [published initializer](https://api.hevyapp.com/docs/swagger-ui-init.js). The relevant contract facts and request shapes are recorded inline below so this specification remains useful without access to the transient REA ledger.

## 1. System Topology & Data Relationships

### 1.1 Domain topology

```text
Exercise catalog + user exercise preferences
                  |
                  v
Routine -> ordered Routine_Exercise -> ordered Routine_Set targets
                  |
        Start Routine: deep snapshot
                  v
Workout_Session -> ordered Session_Exercise -> actual Workout_Set rows
                  |                              |
                  |                       Complete Set command
                  |                              v
                  |                         Rest_Timer
                  v
Completed-session history -> Previous column / exercise history

UI commands -> in-memory projection -> local transactional store + outbox
                                           |
                                      sync coordinator
                                           |
                              authenticated backend + database

Local timer state -> OS notification/live-status adapter
```

The engine has five boundaries: catalog service, routine aggregate, workout aggregate, history read model, and synchronization/notification adapters. A single backend with transactional modules is sufficient; separate deployed microservices are not required.

The local database is authoritative for a workout on its originating device. The server is authoritative for account identity, ownership, catalog distribution, and accepted shared revisions. Timers must work with no server connection. History and saved routines have a local cache. Images/instructional media are optional cached assets; their absence must not prevent logging.

**Core separation:** an exercise is a movement definition; a routine is a reusable plan; a session is one performance of that plan; a set is a recorded attempt within a specific occurrence of an exercise. Changes flow between those concepts only through explicit commands.

### 1.2 Strict relational schema conventions

The following is a logical schema for Tracker, **not recovered Hevy tables**. PostgreSQL-like types describe the server contract. A local SQLite representation uses text UUIDs, integer booleans, UTC epoch milliseconds, and validated decimal storage. Do not assume SQLite enforces the same type semantics automatically.

- `UUID`: client-generated stable identifier; `TEXT`: Unicode string; `TIMESTAMPTZ`: UTC instant; `JSON`: versioned structured value.
- `NN`: required; `?`: nullable; `PK`: primary key; `FK`: foreign key; `UQ`: unique constraint.
- All mutable aggregate roots carry `version BIGINT NN`, `created_at TIMESTAMPTZ NN`, `updated_at TIMESTAMPTZ NN`, and `deleted_at TIMESTAMPTZ ?`, unless explicitly local-only.
- All owned aggregate reads/writes are scoped to the authenticated user. Never trust a submitted creator/user ID to authorize access.
- Weight is canonical kilograms, distance meters, duration/rest integer seconds. Display units are preferences, not alternate storage fields. Decimal conversion must avoid repeated rounding.
- Display order indexes are zero-based, contiguous per parent; visible set numbers are one-based derived labels. Neither is an entity identity.

#### User and Exercise

| Entity                     | Fields and relationships                                                                                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `User`                     | `id UUID PK`; account/authentication fields outside this engine                                                                                                                                                                                        |
| `Exercise`                 | `id UUID PK`; `origin ENUM(system,custom) NN`; `owner_user_id UUID ? FK User.id`; `name TEXT NN`; `normalized_name TEXT NN`; `tracking_type ENUM NN`; `equipment_code TEXT NN`; `instructions TEXT ?`; `media_asset_id UUID ?`; common revision fields |
| `Muscle_Group`             | `code TEXT PK`; `display_name TEXT NN`                                                                                                                                                                                                                 |
| `Exercise_Muscle`          | `exercise_id UUID FK Exercise.id`; `muscle_code TEXT FK Muscle_Group.code`; `role ENUM(primary,secondary) NN`; PK `(exercise_id,muscle_code)`                                                                                                          |
| `User_Exercise_Preference` | PK `(user_id UUID FK User.id, exercise_id UUID FK Exercise.id)`; `weight_unit ENUM(kg,lb) ?`; `distance_unit ENUM(m,km,mi) ?`; `manual_rest_seconds INT ?`; `rest_manually_set BOOLEAN NN`; `updated_at TIMESTAMPTZ NN`                                |
| `User_Exercise_Note`       | `id UUID PK`; `user_id UUID FK User.id`; `exercise_id UUID FK Exercise.id`; `body TEXT NN`; `display_order INT NN`; common revision fields; notes are private to the user                                                                              |
| `User_Workout_Preference`  | `user_id UUID PK FK User.id`; `default_rest_seconds INT NN`; `previous_scope ENUM(any_workout,same_routine) NN`; `rpe_enabled BOOLEAN NN`; `updated_at TIMESTAMPTZ NN`                                                                                 |

Exercise constraints: system entries have no owner; custom entries require an owner. Each usable exercise has exactly one primary muscle and zero or more distinct secondary muscles. Enforce the primary-count rule in the aggregate transaction. Exercise type becomes immutable after creation; create another identity for a different tracking mode. Owners can edit their custom definitions, not system definitions. Deletion archives the definition so routine/history references remain resolvable.

Custom tags are **not verified Hevy fields**. If Tracker later needs tags, add an owner-scoped `Exercise_Tag(user_id,exercise_id,tag)` relation as an extension; tags are not part of baseline compatibility or the published custom-exercise payload.

#### Routine and ordered template children

| Entity             | Fields and relationships                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Routine`          | `id UUID PK`; `creator_id UUID NN FK User.id`; `name TEXT NN`; `notes TEXT ?`; `folder_id UUID ?` to an optional folder aggregate; common revision fields (`created_at` is the requested Created Date)                                                                                                                                                   |
| `Routine_Exercise` | `id UUID PK`; `routine_id UUID NN FK Routine.id`; `exercise_id UUID NN FK Exercise.id`; `display_order INT NN`; `rest_seconds INT NN`; `notes TEXT ?`; `superset_key TEXT ?`; UQ `(routine_id,display_order)`                                                                                                                                            |
| `Routine_Set`      | `id UUID PK`; `routine_exercise_id UUID NN FK Routine_Exercise.id`; `display_order INT NN`; `set_type ENUM(normal,warmup,failure,dropset) NN`; `target_weight_kg NUMERIC(10,3) ?`; `target_reps INT ?`; `rep_min INT ?`; `rep_max INT ?`; `target_duration_seconds INT ?`; `target_distance_m NUMERIC(12,3) ?`; UQ `(routine_exercise_id,display_order)` |

`Routine_Set` is necessary: the requested five-table model alone cannot represent per-set programming or rep ranges. Do not store template targets in historical `Workout_Set` rows.

`Routine_Exercise.id` identifies an **occurrence**, allowing an exercise to appear twice with different targets. Do not use `(routine_id,exercise_id)` as a unique key. Hevy's exact duplicate-occurrence UI policy is [U]; preserving occurrence identity is a reconstruction safeguard.

Set targets allow either a single positive `target_reps` or a complete inclusive pair `rep_min <= rep_max`; the two modes are mutually exclusive. Irrelevant metrics are null. Blank targets are permitted in a draft/saved template and require actual values when completing a set. No target RPE is exposed in the baseline builder.

#### Workout session and actual performance

| Entity             | Fields and relationships                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Workout_Session`  | `id UUID PK`; `user_id UUID NN FK User.id`; `routine_id UUID ? FK Routine.id`; `source_routine_version BIGINT ?`; `routine_snapshot_json JSON ?`; `name TEXT NN`; `started_at TIMESTAMPTZ NN`; `ended_at TIMESTAMPTZ ?`; `status ENUM(active,paused,finishing,completed,discarded) NN`; `finish_previous_status ENUM(active,paused) ?`; `execution_cursor_json JSON ?`; `paused_at TIMESTAMPTZ ?`; `paused_total_ms BIGINT NN`; `duration_override_seconds INT ?`; `description TEXT ?`; common revision fields           |
| `Session_Exercise` | `id UUID PK`; `session_id UUID NN FK Workout_Session.id`; `exercise_id UUID NN FK Exercise.id`; `source_routine_exercise_id UUID ?`; `display_order INT NN`; `name_snapshot TEXT NN`; `tracking_type_snapshot ENUM NN`; `rest_seconds INT NN`; `notes TEXT ?`; `superset_key TEXT ?`; UQ `(session_id,display_order)` and `(id,session_id,exercise_id)`                                                                                                                                                                   |
| `Workout_Set`      | `id UUID PK`; `session_exercise_id UUID NN`; `session_id UUID NN`; `exercise_id UUID NN`; `source_routine_set_id UUID ?`; `set_number INT NN`; `set_type ENUM(normal,warmup,failure,dropset) NN`; `reps INT ?`; `weight_kg NUMERIC(10,3) ?`; `duration_seconds INT ?`; `distance_m NUMERIC(12,3) ?`; `rest_time_allowed_seconds INT ?`; `rpe NUMERIC(3,1) ?`; `is_completed BOOLEAN NN`; `completed_at TIMESTAMPTZ ?`; `target_snapshot_json JSON NN`; `updated_at TIMESTAMPTZ NN`; UQ `(session_exercise_id,set_number)` |

`Workout_Set` has a composite FK `(session_exercise_id,session_id,exercise_id)` to the matching `Session_Exercise` columns. This prevents mismatched redundant IDs. `set_number` is contiguous and one-based within an occurrence. The source routine child IDs are historical lineage values, deliberately **not live foreign keys**: deleting a template child must not destroy session lineage. The session's full routine snapshot preserves the original targets, child IDs, names, order, and settings.

Session names/types are snapshots; renaming a custom exercise later must not reinterpret historical units or labels. Template references are nullable for empty workouts. Soft-deleting a routine retains session references; purging a routine requires preserving its snapshot and nulling the live reference under a controlled migration.

Only completed sets contribute to saved performance and history. An active session can contain prefilled but unchecked rows; those rows are not evidence of performed work. A completed session must have at least one completed valid set, a non-null end time, and an end time at/after its start. `discarded` never enters performance history.

#### Timers, drafts, and synchronization support

| Entity                          | Fields and relationships                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Rest_Timer`                    | `id UUID PK`; `session_id UUID NN FK Workout_Session.id`; `source_set_id UUID NN FK Workout_Set.id`; `generation INT NN`; `status ENUM(running,expired,skipped,cancelled) NN`; `started_at TIMESTAMPTZ NN`; `deadline_at TIMESTAMPTZ NN`; `initial_seconds INT NN`; `adjustment_seconds INT NN`; `notification_key TEXT NN`; `os_notification_id TEXT ?`; `alert_state ENUM(pending,scheduled,unavailable,delivered,unknown) NN`; `updated_at TIMESTAMPTZ NN` |
| `Inline_Set_Timer`              | `set_id UUID PK FK Workout_Set.id`; `state ENUM(stopped,running,paused) NN`; `accumulated_ms BIGINT NN`; `running_since TIMESTAMPTZ ?`; `updated_at TIMESTAMPTZ NN`                                                                                                                                                                                                                                                                                           |
| `Routine_Draft` (local)         | `draft_id UUID PK`; `user_id UUID NN`; `routine_id UUID ?`; `base_version BIGINT ?`; `draft_json JSON NN`; `schema_version INT NN`; `updated_at TIMESTAMPTZ NN`                                                                                                                                                                                                                                                                                               |
| `Set_Input_Draft` (local)       | PK `(set_id UUID FK Workout_Set.id,field_name TEXT)`; `raw_text TEXT NN`; `validation_state ENUM(valid,incomplete,invalid) NN`; `updated_at TIMESTAMPTZ NN`                                                                                                                                                                                                                                                                                                   |
| `Sync_Outbox`                   | `operation_id UUID PK`; `user_id UUID NN`; `aggregate_kind TEXT NN`; `aggregate_id UUID NN`; `base_version BIGINT ?`; `local_sequence BIGINT NN`; `payload_json JSON NN`; `state ENUM(pending,sending,acked,conflict,blocked) NN`; `attempt_count INT NN`; `next_attempt_at TIMESTAMPTZ ?`; `last_error_code TEXT ?`                                                                                                                                          |
| `Sync_Cursor`                   | PK `(user_id UUID,stream TEXT)`; `server_cursor TEXT NN`; `updated_at TIMESTAMPTZ NN`                                                                                                                                                                                                                                                                                                                                                                         |
| `Applied_Operation` (server)    | `operation_id UUID PK`; `user_id UUID NN`; `request_hash TEXT NN`; `result_json JSON NN`; `created_at TIMESTAMPTZ NN`                                                                                                                                                                                                                                                                                                                                         |
| `Local_Applied_Command` (local) | `operation_id UUID PK`; `user_id UUID NN`; `aggregate_id UUID NN`; `request_hash TEXT NN`; `result_revision BIGINT NN`; `created_at TIMESTAMPTZ NN`; deduplication record committed with the command's aggregate mutation                                                                                                                                                                                                                                     |

Unique local constraints allow one active/paused/finishing session per user on a device and one running rest timer per session. This is **not** a guarantee of global exclusivity across disconnected devices. Each offline device may create its own workout; sync must preserve both rather than silently discard one.

`rest_time_allowed_seconds` is the chosen allowance captured on set completion, not measured rest actually taken. Current timer extensions affect `Rest_Timer`; they do not rewrite the allowance snapshot. Computing actual rest requires additional next-set timing observations, outside the baseline.

### 1.3 Integrity, ownership, and index requirements

- Validate custom exercise visibility when attaching it to a routine/session. A user cannot reference another user's private custom exercise by guessing its ID. Public/shared imports require an explicit import policy, outside this scope.
- Children inherit ownership through their aggregate root. Server transactions validate every child reference; parent FKs alone do not establish authorization.
- Save routine header, ordered exercises, and sets in one transaction. Reordering uses deferred unique checks or a temporary order range inside that transaction, avoiding index collisions during swaps.
- Complete set and create/replace the rest timer in one local transaction. OS scheduling is reconciled afterward because it cannot participate in the database transaction.
- Finish workout and its own durable sync operation are atomic locally. Routine updates are a separate version-checked aggregate operation, so a routine conflict cannot invalidate the workout.
- Index `Exercise(owner_user_id,origin,deleted_at)` plus normalized-name search; muscle/equipment lookup indexes; `Routine(creator_id,updated_at)`; child ordering keys; `Session_Exercise(exercise_id,session_id)`; `Workout_Session(user_id,status,ended_at DESC,id)`; and `Workout_Set(session_exercise_id,is_completed,set_number)`.
- Add `Workout_Session(user_id,routine_id,status,ended_at DESC,id)` for same-routine history. Bounded history scans join indexed exercise occurrences rather than downloading the account on every set render.
- Soft deletion and revision changes invalidate history caches. Do not cascade catalog or routine deletion into workout history.

### 1.4 Published contract versus reconstructed schema

**[API]** The captured [public definition](https://api.hevyapp.com/docs/swagger-ui-init.js) establishes these mappings:

| Hevy public resource                                        | Published facts relevant to this engine                                                                                                                                        |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /v1/exercise_templates`                                | Paginated account-visible exercise templates; template fields include `id`, `title`, `type`, primary/secondary muscles, `equipment`, `is_custom`, and nullable `thumbnail_url` |
| `POST /v1/exercise_templates`                               | Custom definition nested under `exercise`; request uses `exercise_type`, `equipment_category`, `muscle_group`, and `other_muscles`                                             |
| `GET/POST /v1/routines`, `GET/PUT /v1/routines/{routineId}` | Routine title, timestamps, optional folder; ordered exercise/set arrays; response order fields named `index`; per-exercise `rest_seconds`; per-set `rep_range`                 |
| `GET/POST /v1/workouts`, `GET/PUT /v1/workouts/{workoutId}` | Session timestamps, nested exercises and performed sets; response has nullable `routine_id`; set metrics include weight, reps, duration, distance, RPE                         |
| `GET /v1/exercise_history/{exerciseTemplateId}`             | Exercise-specific history entries; optional `start_date`/`end_date`; entries include workout ID and start/end time plus set metrics                                            |
| `GET /v1/workouts/events`                                   | Dated update/delete feed for maintaining a workout cache                                                                                                                       |

API identifiers are opaque strings (catalog examples include short IDs) and folder IDs are numbers. Tracker UUIDs above are its own design. An integration would need an explicit `(provider,resource,external_id,local_id)` mapping; never assume a Hevy catalog ID is a UUID.

The published workout-create body requires a title, start/end times, and exercises. It does not establish a live-session status protocol, per-keystroke writes, rest-timer persistence, or how to submit a routine association on create. No published field should be invented to fill those gaps. The API requires a Pro API key; this investigation did not obtain or use one.

## 2. Step-by-Step Workflow & State Transitions

### A. The Exercise & Custom Exercise Pipeline

#### A.1 User-visible flow and catalog query

**[H]** The catalog opens from Profile → Exercises or **Add Exercise** in a routine/live workout. It supports text search and equipment/muscle filters; exercise detail provides instructions, animation, statistics, and history. [Exercise-library help](https://help.hevyapp.com/hc/en-us/articles/35688251991575-Hevy-Exercise-Library-400-Exercises-and-Custom-Exercises).

**[R] Query contract:** resolve one catalog view consisting of non-archived system exercises plus non-archived custom exercises owned by the current user. Apply the visibility predicate before search or filters. Merge by stable ID, not name. Two users may create identically named movements without sharing history.

| Stage         | Required engine behavior                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Open picker   | Read cached definitions immediately; refresh catalog/custom changes when connected                                         |
| Type search   | Normalize case/spacing/diacritics; use local indexed search; debounce expensive remote refresh, not input feedback         |
| Apply filters | Combine search, equipment, and muscle predicates; document whether muscle filter includes secondary targets (Tracker: yes) |
| Sort results  | Tracker policy: exact/prefix matches, then name with ID tie-breaker; recent/custom sections may appear when query is empty |
| Select        | Maintain an ordered selection list of IDs; selection does not mutate the routine/session until confirmation                |
| Confirm       | Return IDs in selection order; create fresh occurrence IDs in the caller's aggregate                                       |
| Empty result  | Show no matches and an accessible Create action; retain search/filter context when returning                               |

Hevy's exact search ranking, tokenization, cache format, and request timing are [U]. The search contract above is an intentional reproducible alternative.

#### A.2 Create, edit, and duplicate

**[H]** Profile → Exercises → Create → fill details → Save. Documented fields are name, equipment, primary and secondary muscles, exercise type, and optional media. Mobile editing cannot change the saved exercise type. Duplicating creates a custom exercise with fresh performance history. [Create/edit/duplicate help](https://help.hevyapp.com/hc/en-us/articles/34264544382615-How-to-Create-Edit-and-Duplicate-Custom-Exercises-in-Hevy).

**[API] Published custom-exercise request shape**, using illustrative values:

```json
{
  "exercise": {
    "title": "Incline Cable Press - My Setup",
    "exercise_type": "weight_reps",
    "equipment_category": "machine",
    "muscle_group": "chest",
    "other_muscles": ["shoulders", "triceps"]
  }
}
```

This is the shape declared for `POST /v1/exercise_templates`, not captured mobile traffic. Media and tags are absent from that request schema; the mobile media-upload contract is [U]. [Published contract](https://api.hevyapp.com/docs/swagger-ui-init.js).

**[R] Tracker save command envelope:** `operation_id: UUID`, `schema_version: 1`, `exercise_id: UUID`, and `exercise: {name, tracking_type, equipment_code, primary_muscle_code, secondary_muscle_codes[], media_asset_id?}`. The authenticated user supplies ownership server-side; local state binds the same account. Tags, if added later, require a separate documented extension.

State path: `editing → validating → saving_locally → saved_pending_sync → synced`; validation errors return to `editing`; remote rejection becomes `blocked_sync` while retaining the local object and references.

1. Allocate the exercise identity before saving so offline routines can reference it.
2. Validate nonblank name, supported type/equipment, exactly one primary muscle, and unique secondary muscles excluding the primary.
3. Atomically insert the definition, muscle relations, and outbox operation. Show local save success only after commit.
4. Update the catalog projection and return the new ID to the original picker without losing its selected items or routine draft.
5. Upload optional media separately; retain a local preview and placeholder if upload is pending. Missing media must not block logging.
6. Sync the custom exercise before routines/workouts referencing it. Preserve the stable local identity if an external service allocates another ID.
7. Reject type changes to an existing identity. Duplicate with a new ID instead; never copy old sets/history into that new identity.

Hevy documents several metric combinations and pinned exercise notes, but not arbitrary tags. [Custom-exercise feature](https://www.hevyapp.com/features/custom-exercises/). Tracker keeps pinned notes under `User_Exercise_Note`, routine notes under `Routine_Exercise`, and one-session notes under `Session_Exercise`; these scopes must not overwrite one another.

#### A.3 Metric capability contract

Use an explicit capability descriptor to render/validate set inputs. The following semantic types are Tracker names, not assumed translations of every Hevy enum:

| Tracking mode          | Actual fields required on completion | Rules                                                      |
| ---------------------- | ------------------------------------ | ---------------------------------------------------------- |
| External weight + reps | `weight_kg`, `reps`                  | Weight >= 0; reps positive                                 |
| Bodyweight reps        | `reps`                               | External weight null                                       |
| Weighted bodyweight    | added `weight_kg`, `reps`            | Store external added load, not body mass                   |
| Assisted bodyweight    | assistance `weight_kg`, `reps`       | Positive assistance magnitude; never infer negative weight |
| Duration               | `duration_seconds`                   | Positive completed duration                                |
| Weight + duration      | `weight_kg`, `duration_seconds`      | Weight >= 0, duration positive                             |
| Distance + duration    | `distance_m`, `duration_seconds`     | Both positive                                              |
| Weight + distance      | `weight_kg`, `distance_m`            | Weight >= 0, distance positive                             |

Optional RPE applies to repetition-based modes in the baseline; null means unrecorded. The public workout request lists allowed RPE values `6, 7, 7.5, 8, 8.5, 9, 9.5, 10` (not every half-step). Use that exact set for public-API interoperability; broader Tracker values would be a separate product decision. Bodyweight-volume and assisted-load calculations require their own documented analytics policy; do not silently sum body mass into `weight_kg`.

### B. The Routine Builder Workflow

#### B.1 Entry and local draft lifecycle

**[H]** Workout → New Routine → optionally choose folder → name routine → add exercises and configure sets/targets/rests → Save. Saved routines can be reused, edited, or organized in folders. [Routine feature](https://www.hevyapp.com/features/gym-routines/).

**[H]** Multiple exercises can be selected; exercise menus support drag reordering, replacement, removal, and supersets. Set targets can use rep ranges; live RPE is not part of routine construction. [Exercise-programming options](https://www.hevyapp.com/features/exercise-programming-options/).

**[R] Draft aggregate:** `{draft_id, routine_id?, base_version?, name, notes, folder_id?, ordered_occurrence_ids[], occurrences_by_id, sets_by_id, dirty, validation_errors}`. All child IDs are stable from allocation, including unsaved children.

1. **New:** create a durable empty draft. **Edit:** copy the saved routine and capture its version; never edit the saved projection by reference.
2. Name edits update draft memory immediately and serialize through an ordered local write queue. Preserve raw text during editing; trim/validate on Save.
3. Confirming a picker selection appends one occurrence per selected exercise. Snapshot default set targets according to an explicit policy: Tracker uses the last completed performance if available, otherwise one blank normal set. Hevy's exact default-set-count/fallback algorithm is [U].
4. Resolve rest allowance once when adding the occurrence: existing occurrence value → user manual exercise preference → global default. Store the resolved integer. `0` means off; null is allowed only in unresolved draft/input contracts. A manual rest edit updates both this occurrence and the user's manual exercise preference, atomically on save; it does not retroactively rewrite other saved routine occurrences.
5. Set edits affect `Routine_Set` targets. A range such as 8–12 is a target; an actual workout set will record a single achieved count.
6. Reordering changes the ordered list of occurrence IDs, preserving every occurrence's sets, notes, and rest. On drop, regenerate contiguous indexes and persist one structural draft operation. Do not key rows or input focus by index.
7. Removing an occurrence removes it and its sets from the draft; an undo can restore the same IDs before save. Replacing a movement allocates a new occurrence or explicitly clears incompatible targets; never silently reuse metrics of another type.
8. Drag handles need a non-drag alternative such as Move Up/Down for accessibility. Large pickers/history use windowed lists; typing in one row should not rerender every set.
9. Leaving the builder retains the draft for recovery. Explicit Discard deletes the draft only; it does not delete the saved routine.

State path: `clean_draft ↔ dirty_draft → validating → saving_locally → saved_pending_sync → synced`. An edit based on a stale remote revision becomes `conflict`; preserve the draft and offer a reviewed merge or a new routine copy.

#### B.2 Final Tracker Save Routine payload

**[R] Command schema example.** Tokens such as `<uuid>` represent typed UUID fields, not literal values. This is a proposed Tracker command, not a Hevy request:

```json
{
  "operation_id": "<uuid>",
  "schema_version": 1,
  "base_version": null,
  "routine": {
    "id": "<routine-uuid>",
    "name": "Upper A",
    "notes": "Controlled repetitions",
    "folder_id": null,
    "exercises": [
      {
        "id": "<occurrence-uuid>",
        "exercise_id": "<exercise-uuid>",
        "display_order": 0,
        "rest_seconds": 120,
        "notes": "Bench at slight incline",
        "superset_key": null,
        "sets": [
          {
            "id": "<template-set-uuid>",
            "display_order": 0,
            "set_type": "normal",
            "target_weight_kg": 40,
            "target_reps": null,
            "rep_min": 8,
            "rep_max": 12,
            "target_duration_seconds": null,
            "target_distance_m": null
          }
        ]
      }
    ]
  }
}
```

Create uses `base_version=null`; editing requires the saved integer version. The server derives `creator_id`, authoritatively assigns creation/update timestamps, and compares the base revision. Offline creation also stores a local timestamp for presentation; server receipt time must not shift workout event times.

Save validates at least one occurrence with at least one planned set, name, capabilities, ownership, range pairs, unique child IDs, and complete ordering. This nonempty-template rule is Tracker policy. Header/children/outbox commit together; only then remove the saved local draft. A crash between commit and cleanup can safely rediscover that the draft was already saved via `operation_id`.

#### B.3 Corresponding published Hevy routine contract

**[API]** The external `POST /v1/routines` shape is nested under `routine` and differs from Tracker's envelope:

```json
{
  "routine": {
    "title": "Upper A",
    "folder_id": null,
    "notes": "Controlled repetitions",
    "exercises": [
      {
        "exercise_template_id": "<opaque-hevy-id>",
        "superset_id": null,
        "rest_seconds": 120,
        "notes": "Bench at slight incline",
        "sets": [
          {
            "type": "normal",
            "weight_kg": 40,
            "reps": null,
            "distance_meters": null,
            "duration_seconds": null,
            "custom_metric": null,
            "rep_range": { "start": 8, "end": 12 }
          }
        ]
      }
    ]
  }
}
```

The captured request schemas use arrays without explicit `index` fields; response schemas expose ordered `index` values. That supports treating array order as significant for a reconstruction, but exact server reordering behavior was not exercised. The public contract does not expose Tracker's occurrence IDs, creator field, optimistic concurrency, or local-draft format. [Published definition](https://api.hevyapp.com/docs/swagger-ui-init.js).

### C. Active Workout & Timer Engine (The Core Loop)

#### C.1 Start Routine: instantiate a session snapshot

**[H]** Start Routine opens a live workout with a duration stopwatch. Empty workouts and copying past workouts are alternate entry paths. [Logging guide](https://help.hevyapp.com/hc/en-us/articles/35361530647959-How-to-Log-a-Workout-in-the-Hevy-App-Step-by-Step-Guide).

**[R] Start transaction:**

1. Look for an existing local active/paused/finishing session for this user. Resume it or require an explicit finish/discard before starting another; never silently replace it.
2. Allocate a session UUID and one stable Start operation identity, so a double tap cannot create two sessions.
3. Read one consistent saved routine revision. Store `routine_id`, version, full immutable source snapshot, name, and start instant.
4. Copy routine occurrences to new `Session_Exercise` IDs in the same order; retain source occurrence lineage. Snapshot movement type/name and exercise-specific settings.
5. Copy planned set slots to new `Workout_Set` IDs with source-set lineage and target snapshots. Seed the visible numeric inputs from routine targets where defined, but set `is_completed=false`, `completed_at=null`, and `rpe=null`.
6. For rep ranges, keep the range as guidance and require a single achieved rep count; do not assume the upper bound was performed.
7. Persist the entire active snapshot before presenting a durable started state. Active edits stay local in this baseline; remote live mirroring is optional and requires another protocol.
8. Prefetch history for the visible/next exercises and cache references separately from mutable inputs. Render the session immediately even when history is unavailable.
9. Start the displayed duration as a projection of stored timestamps. Register desired lock-screen/notification state through an adapter; failure there cannot cancel the session.

The source routine and previous performance are different objects: template targets initialize inputs; history fills the Previous column. Neither is continuously copied over user edits.

#### C.2 Session and set state machines

| Current state                   | Command/event                        | Next state and effects                                                                                                                |
| ------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| No active session               | Start                                | `active`; snapshot and start time committed                                                                                           |
| `active`                        | Edit field / add / replace / reorder | `active`; local revision advances                                                                                                     |
| `active`                        | Pause overall duration               | `paused`; capture pause instant; independent rest timer continues                                                                     |
| `paused`                        | Resume                               | `active`; accumulate paused interval                                                                                                  |
| `active` or `paused`            | Finish                               | `finishing`; freeze end candidate and preserve prior state for Back                                                                   |
| `finishing`                     | Back to workout                      | Restore prior active/paused state; clear end candidate; active duration includes time spent in review, paused duration remains paused |
| `finishing`                     | Save valid workout                   | `completed`; commit completed projection and outbox, close timers                                                                     |
| `active`, `paused`, `finishing` | Explicit discard                     | `discarded`; cancel timers, exclude from history                                                                                      |
| Any resumable state             | App backgrounded/terminated          | **No domain state transition**; hydrate same state on return                                                                          |

Pause behavior above is Tracker policy; Hevy's detailed pause/rest interaction was not established in this investigation. Pausing the stopwatch does not erase session data or implicitly complete a set.

Each set has `unchecked → completed`, with a reversible `completed → unchecked` command. Input validation is separate: blank/incomplete/invalid input does not become a completed set. An edit to a completed set stays completed only if the new value is valid; an invalid edit must be resolved or explicitly unchecked before final save. A correction to an already completed row must not retrigger the rest timer.

#### C.3 Optimistic input and logged-set pipeline

1. On each keystroke, update only that row's in-memory raw string. Preserve strings such as empty text, a decimal separator, or an unfinished duration; do not coerce them to zero.
2. Queue the corresponding `Set_Input_Draft` write immediately in sequence order. Valid parsed metrics update `Workout_Set` in the same local write transaction. An invalid raw draft leaves the previous valid numeric value intact but visibly invalidates the field.
3. The UI is optimistic while the local write is pending. After commit it is locally durable; network acknowledgment is not required. A disk-write failure leaves an explicit unsaved/error state with retry, rather than claiming persistence.
4. Completing a set flushes pending raw edits, validates all capability-required fields, and captures a single canonical metric payload. A repeated complete command with the same operation identity is a no-op.
5. In one transaction, mark complete, capture `completed_at`, snapshot `rest_time_allowed_seconds`, evaluate any immediate record projection, and update timer state according to C.4.
6. Only after successful commit play the completion feedback and reconcile native notification/live-status state. Transient feedback never substitutes for a stored set.
7. Checkbox completion and input mutation are separate commands. Editing reps/weight alone neither logs performance as completed nor starts rest.
8. Unchecking cancels a currently running timer only if that timer belongs to that set/generation. It cannot cancel a newer timer triggered by a different set. Checking again creates a fresh completion event/generation.

**[R] Complete Set command fields:** `operation_id`, `session_id`, `session_exercise_id`, `set_id`, `expected_local_revision`, `metrics:{reps,weight_kg,duration_seconds,distance_m,rpe}`, and `completed_at`. Canonical units and stable IDs make row reorder irrelevant. Persist command deduplication alongside the local aggregate revision; a remote workout snapshot is not sent once per keystroke.

There is an unavoidable interval between immediate visual feedback and local commit. A process kill inside that interval may lose the uncommitted characters; the engine must recover the last committed edit and must not promise zero-loss for work that never reached storage.

#### C.4 Rest timer rules and persistence

**[H]** Completing a set starts its exercise's configured rest timer. Rest can be configured in a routine or active workout, disabled per exercise, and adjusted on the running countdown by ±15 seconds. Manual exercise rest choices survive changes to the global default. [Rest-timer help](https://help.hevyapp.com/hc/en-us/articles/35385404949143-Rest-Timer-Default-Rest-Timer-How-to-Add-Adjust-Volume-and-Sound).

**[H]** The program-building guide specifies that rest does not start when the next set is a dropset. [Program-building help](https://help.hevyapp.com/hc/en-us/articles/34953606698903-Build-a-Workout-Program-Create-Organize-Routines).

**[R] Rules required to remove implementation ambiguity:**

- One rest countdown is active per session. A new eligible set completion replaces the prior countdown; its old notification is cancelled. Hevy's exact concurrent-countdown policy is [U].
- Resolve the next set using the session's execution order, including the superset cursor. If that next set is a dropset, suppress rest. The exact dropset/superset combination in Hevy is [U]; this is Tracker's deterministic interpretation.
- If rest is off (`0`), no countdown starts. A completion that suppresses rest also cancels the prior active countdown so an unrelated old rest alert cannot fire during a drop sequence.
- Otherwise store `started_at`, `deadline_at = completion instant + allowance`, source set, generation, and notification identity. A UI tick merely redraws `max(0, ceil((deadline-now)/1000))`.
- `+15`/`-15` modifies the deadline and adjustment total, then reconciles notification scheduling. A deadline reduced to/past now expires once. Editing an exercise's configured rest affects future completions; it does not reset the already-running countdown unless an explicit current-timer command is used.
- Skip changes the current timer to `skipped`; natural expiry changes it to `expired`. A generation check prevents an old expiry callback from expiring a newer countdown.
- Store notification intent before calling the OS. Use a stable session/timer-generation identity and reconcile existing requests on resume. Persist the returned scheduling identifier when needed. Cancel/replace old requests even when the UI that created them has unmounted.
- A scheduled notification is a reminder, not the timer's source of truth. Notifications may be denied, silenced, delayed, or unavailable. On resume, the stored deadline determines whether rest is already over; never restart a full allowance just because no callback ran.
- Final save/discard cancels rest and inline timers and removes lock-screen state. Stale notification actions for completed/discarded sessions are ignored. Opening finish review cancels rest and folds any running inline timer into its accumulated duration at the candidate end instant; Back leaves inline timers paused until explicitly restarted.

**[H]** Hevy documents lock-screen/background workout information, set completion, rest adjustments, and expiry alerts via its live-activity surfaces. [Live-activity feature](https://www.hevyapp.com/features/live-activity/). **[U]** Its native service, scheduling mechanism, and force-stop guarantees are not disclosed.

#### C.5 Three independent clocks

| Clock              | Stored truth                                                             | Display / behavior                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Overall workout    | start/end instants, pause intervals, optional explicit duration override | While active: elapsed since start minus completed/current pauses; completed: frozen end-start minus pauses, unless manually overridden |
| Rest countdown     | timer deadline + generation                                              | Remaining time derived from deadline; no cumulative interval counter                                                                   |
| Timed exercise set | accumulated duration + running segment start + state                     | Stopwatch counts upward; pause folds segment into accumulated duration; completing the set freezes and writes actual seconds           |

The workout start/end timestamps represent the wall-clock interval. If pauses or an explicit edited duration differ from that interval, store both concepts rather than falsifying the end time. Rest continues during a paused workout in this design; app backgrounding alone pauses none of the clocks.

**[H]** Hevy's optional inline timer provides start/pause controls for duration sets. [Workout settings](https://www.hevyapp.com/features/workout-settings/). The target duration remains a plan; the recorded duration is the stopwatch result or a manually entered actual value. A countdown for a target-duration set is a different feature and is not inferred from the rest timer.

**[R] Background strategy:** persistent timestamps plus OS-scheduled reminders, with foreground display updates only. Do not rely on a JavaScript interval, a mounted screen, a network connection, or a continuously executing background task to preserve elapsed time.

- Prefer monotonic elapsed-time anchors during a known boot/process lifetime to tolerate wall-clock changes; persist wall-clock anchors for reconstruction after termination/reboot.
- If reboot or clock manipulation makes monotonic continuity unavailable, use the persisted wall-clock estimate, clamp invalid negative results, and allow duration correction. Exact elapsed time cannot always be recovered if the user changes the clock while the app is dead; mark it estimated rather than invent precision.
- Reconcile on launch, foreground return, notification action, and timer command. A periodic UI refresh is disposable and can stop while hidden.
- Native notification actions must dispatch the same durable domain commands as the foreground UI. Lock-screen editing is optional for Tracker's first implementation, not a prerequisite for persistence.

Android alarm timing/permissions and battery restrictions require platform-specific handling; precise audible alerts cannot be assumed merely because a deadline is accurate. [Android alarm documentation](https://developer.android.com/develop/background-work/services/alarms). Choose and verify the appropriate Expo SDK/native adapter during implementation. This document adds no dependency and specifies no unverified Expo API calls.

#### C.6 Finish, save, and optional routine update

**[H]** Finish opens a save/review flow with editable workout name, duration, and date/time. A workout can be saved with at least one completed set; only completed sets/exercises appear in saved performance. [Workout-log feature](https://www.hevyapp.com/features/workout-log/).

**[H]** Structural edits (reorder, add/remove exercises or sets) trigger Update Routine / Keep Original Routine. Weight/reps edits alone do not trigger that structural choice. [Update-choice help](https://help.hevyapp.com/hc/en-us/articles/38387296276375-Update-Routine-vs-Keep-Original-Routine).

**[H]** Input weight/reps updates to the routine are controlled separately by Save Workout → Routine Settings → Update Routine Values. Rep-range exercises keep their programmed values even when that setting is on. The Previous-column setting controls only historical display. [Previous versus routine values](https://help.hevyapp.com/hc/en-us/articles/34105442929943-Previous-Workout-Values-Vs-Routine-Values-How-to-Adjust-in-Settings).

**[R] Finish transaction and propagation:**

1. Flush pending field writes and pause/freeze the finish review at a candidate end instant. Cancel the current rest reminder; do not lose the session if review is dismissed.
2. Validate at least one completed set and no unresolved invalid drafts on completed rows. Prompt explicitly about unchecked rows, then exclude them from completed performance. Keep their planned structure in the session snapshot for recovery/template comparison.
3. Compute the structural diff from the full source routine snapshot, not from the filtered completed-only export. An unchecked exercise must not accidentally be deleted from the template.
4. Capture two separate choices: `structural_update = keep|apply` and `update_routine_values = boolean`. For unchanged structure the first choice is omitted.
5. Commit the completed session and its outbox operation locally. Close clocks and refresh local history. Network failure does not keep the user trapped in the workout screen.
6. If requested, derive a separate routine update against `source_routine_version`: apply explicit structural edits and eligible numeric updates by source occurrence/set identity. A new occurrence receives new template child IDs.
7. Numeric policy: update only completed valid, mapped non-range sets; retain targets for unchecked/missing slots and range-enabled occurrences. Exact mixed warm-up/deleted-slot mappings in Hevy are [U]; never shift values onto unrelated sets by array index alone.
8. A routine revision conflict leaves the workout saved and the routine update pending review. Do not overwrite a newer routine or roll back actual performance because its template changed elsewhere.
9. Export only completed rows to history/downstream workout integrations. Retain full plan/structure privately; abandoned/unchecked values do not count as performed sets.

### D. Historical Context Retrieval

#### D.1 User-visible contract

**[H]** Live workouts show previous performance in a separate column. Tapping a previous value can copy it into the current row. A newly added fifth set has no previous value if only four were recorded last time; exercise detail exposes broader history/statistics. [Previous-values feature](https://www.hevyapp.com/features/track-exercises/).

The lookup must retrieve the **latest eligible exercise performance and its full set collection**, not simply the last individual set. A top-one-set query would populate only one row and could select a warm-up or drop set with the wrong context.

#### D.2 Exact reconstructed lookup

**[R] Query inputs:** authenticated `user_id`, `exercise_id`, `current_session_id`, current routine ID, `scope`, `source_routine_exercise_id` (nullable), zero-based `occurrence_ordinal` among the current session's occurrences of that movement, and `as_of=current_session.started_at`. Restrict to completed nondeleted sessions, completed sets, and workouts ending at/before `as_of`. The end-time ordering and as-of cutoff are Tracker decisions; Hevy's precise sort/cutoff rules are [U].

For `same_routine`, require a non-null matching routine ID. Tracker shows no previous value when the current session has no routine or no matching prior performance; it never silently falls back to any-workout history. A UI action can explicitly switch scope.

Conceptual parameterized read query (specification only):

```sql
WITH eligible_occurrences AS (
  SELECT se.id, se.session_id, se.display_order,
         se.source_routine_exercise_id, ws.ended_at,
         (SELECT COUNT(*) FROM Session_Exercise earlier
          WHERE earlier.session_id = se.session_id
            AND earlier.exercise_id = se.exercise_id
            AND earlier.display_order < se.display_order) AS occurrence_ordinal
  FROM Workout_Session ws
  JOIN Session_Exercise se ON se.session_id = ws.id
  WHERE ws.user_id = :user_id
    AND se.exercise_id = :exercise_id
    AND ws.status = 'completed'
    AND ws.deleted_at IS NULL
    AND ws.id <> :current_session_id
    AND ws.ended_at <= :as_of
    AND (:scope = 'any_workout'
         OR (:scope = 'same_routine'
             AND :routine_id IS NOT NULL
             AND ws.routine_id = :routine_id))
    AND EXISTS (
      SELECT 1 FROM Workout_Set s
      WHERE s.session_exercise_id = se.id AND s.is_completed = TRUE
    )
), latest_session AS (
  SELECT session_id
  FROM eligible_occurrences
  ORDER BY ended_at DESC, session_id DESC
  LIMIT 1
), previous_occurrence AS (
  SELECT e.id
  FROM eligible_occurrences e
  JOIN latest_session latest ON latest.session_id = e.session_id
  ORDER BY CASE
             WHEN :scope = 'same_routine'
               AND :source_routine_exercise_id IS NOT NULL
               AND e.source_routine_exercise_id = :source_routine_exercise_id THEN 0
             WHEN e.occurrence_ordinal = :occurrence_ordinal THEN 1
             ELSE 2
           END,
           e.display_order ASC
  LIMIT 1
)
SELECT s.*
FROM Workout_Set s
JOIN previous_occurrence p ON p.id = s.session_exercise_id
WHERE s.is_completed = TRUE
ORDER BY s.set_number ASC;
```

Multiple occurrences of the same movement need an explicit policy. The query first chooses the latest eligible session, then chooses an occurrence inside it: for same-routine sessions prefer source routine occurrence identity; otherwise prefer the corresponding occurrence ordinal. If neither match exists, use the first completed occurrence in that latest session. Do not search an older session just to find a better occurrence match. This is a stated fallback, not verified Hevy behavior.

Do not fuzzy-match history by exercise name, equipment label, or muscle. A duplicated custom exercise has a new identity and no inherited history. Unit conversion is for display/copy; keep source canonical values and provenance.

#### D.3 Row alignment, loading, and cache rules

1. Return `{source_session_id, source_session_end, source_occurrence_id, scope, sets[]}`. Each set includes its source set number/type and canonical metrics. Previous values never become current values without the explicit copy action.
2. Align rows by source template-set lineage where compatible, then by set-type-relative ordinal (normal with normal, warm-up with warm-up). If neither matches, show an empty previous cell. These matching rules are [R]; Hevy's exact alignment after set-type changes is [U].
3. The fifth normal set stays empty when there are only four eligible source normal sets. Never repeat the final historical row or mix rows from older workouts to fill holes.
4. On opening an exercise card, read cached history immediately and fetch/revalidate asynchronously. Use one request per exercise/scope, deduplicated across rows; prefetch the next visible card. Ignore stale responses after scope/identity changes.
5. Cache key includes user, exercise, scope, routine if scoped, occurrence policy, and as-of instant. Account changes clear the presentation cache. Cache entries carry source revisions and coverage metadata.
6. Tapping Previous issues a normal input-patch command; the row remains unchecked and rest does not start. Preserve optional RPE unless explicitly copying it is part of the chosen UI contract.
7. Exercise detail/history can open over or beside the active workout. Its navigation never destroys session state, timers, scroll position, or pending input drafts.
8. Completing/editing/deleting a past workout invalidates affected exercise history. A completed offline workout can become previous context for the next local workout before sync.
9. Offline cache miss is distinct from no historical performance. Show “History unavailable offline” when cache coverage cannot establish absence; never present an incomplete cache as a definitive lifetime result.

**[API]** Hevy's public exercise-history endpoint exposes date filtering and per-set metrics with workout identifiers/times. The captured schema does **not** expose a routine filter, set index, or occurrence ID in history entries, and does not declare sort order. A public-API consumer needs workout details to recover routine context and set ordering; it cannot assume the endpoint alone implements the query above. [Published definition](https://api.hevyapp.com/docs/swagger-ui-init.js).

## 3. Structural Wireframe & Component Hierarchy

These are proposed responsibilities and data boundaries, not recovered Hevy component names or a visual implementation. Navigation belongs in Tracker's Expo Router screens; domain stores, repositories, and reusable components live outside `src/app/`. Apply the project design skill before implementing UI.

```text
ApplicationRoot
├── AccountScope / LocalDatabaseProvider / RecoveryCoordinator
├── WorkoutEngineProvider (survives route changes)
│   ├── WorkoutCommandService
│   ├── TimerCoordinator -> NotificationAndLiveStatusAdapter
│   ├── HistoryRepository
│   └── SyncCoordinator -> Outbox / RemoteGateway
└── Router
    ├── RoutineDashboard
    │   ├── ActiveWorkoutResumeBanner
    │   ├── NewRoutineAction / StartEmptyWorkoutAction
    │   └── RoutineFolderList
    │       └── RoutineCard
    │           ├── Name / ExercisePreviewList
    │           ├── StartRoutineAction
    │           └── RoutineMenu (edit / duplicate / delete)
    ├── RoutineBuilderScreen
    │   ├── BuilderHeader (Save / local-save status)
    │   ├── RoutineNameInput
    │   ├── OrderedRoutineExerciseList
    │   │   └── RoutineExerciseCard [key = occurrence ID]
    │   │       ├── ExerciseTitle / Menu / ReorderHandle
    │   │       ├── RoutineNoteInput / RestDurationPicker
    │   │       └── RoutineSetRow [key = template set ID]
    │   │           └── SetType / TargetMetricInputs / RepRangeToggle
    │   └── AddExerciseAction -> ExercisePicker
    ├── ExercisePicker (shared caller-return contract)
    │   ├── SearchInput / EquipmentFilter / MuscleFilter
    │   ├── RecentExerciseSection / CustomExerciseSection
    │   ├── VirtualizedExerciseResults -> ExerciseSelectionRow
    │   ├── OrderedSelectionFooter
    │   └── CreateExerciseAction -> CustomExerciseEditor
    ├── CustomExerciseEditor
    │   └── Name / Equipment / MuscleSelectors / Type / OptionalMedia / Save
    ├── ActiveWorkoutScreen
    │   ├── SessionHeader (elapsed timer / pause / Finish)
    │   ├── LocalPersistenceAndSyncStatus
    │   ├── RestTimerBanner (remaining / ±15 / Skip)
    │   ├── OrderedSessionExerciseList
    │   │   └── ExerciseCard [key = session occurrence ID]
    │   │       ├── ExerciseTitle -> ExerciseDetailSheet
    │   │       ├── PinnedNotes / SessionNote / RestDurationControl
    │   │       ├── MetricColumnHeader (unit selection)
    │   │       ├── SetRowComponent [key = actual set ID]
    │   │       │   ├── SetTypeLabel / SetNumber
    │   │       │   ├── PreviousValueCell (source / copy)
    │   │       │   ├── Weight / Reps / Duration / Distance Inputs
    │   │       │   ├── OptionalRPEInput / InlineStopwatch
    │   │       │   └── CompleteSetControl -> CompleteSet command
    │   │       └── AddSetAction
    │   └── AddExerciseAction / WorkoutSettings / DiscardAction
    ├── ExerciseDetailSheet
    │   ├── Instructions / Media
    │   └── HistoryTab -> HistorySessionGroup -> HistoricalSetRow
    └── FinishWorkoutScreen
        ├── Summary / Name / DateTime / Duration
        ├── StructuralRoutineChoice (conditional)
        ├── UpdateRoutineValuesToggle
        └── SaveWorkoutAction
```

| Component/service  | Owns                                                    | Must not own                                                        |
| ------------------ | ------------------------------------------------------- | ------------------------------------------------------------------- |
| Set row            | Focus, formatting, local raw edit presentation          | Network lifetime, session survival, its own independent timer truth |
| Exercise card      | Occurrence identity, visible history query subscription | Shared catalog mutation or automatic template updates               |
| Workout engine     | Ordered durable commands and session projection         | Route-specific mounted state as the sole copy of performance        |
| Timer coordinator  | Timestamp math, generations, scheduling reconciliation  | Incrementing a counter as elapsed-time truth                        |
| History repository | Scoped reads, provenance, cache coverage                | Writing historical values into active inputs on fetch completion    |
| Sync coordinator   | Idempotent delivery, dependency ordering, conflicts     | Requiring connectivity before local set completion                  |

Mobile constraints: numeric keyboards must support locale decimals; unit changes must not reinterpret existing digits; completion targets need adequate touch areas and screen-reader labels. Preserve focus/keyboard position when adding/reordering rows. Isolate per-row subscriptions and display ticking to avoid rerendering the whole workout each second. Load exercise media/history on demand and retain bounded caches.

## 4. Edge Cases & Offline Architecture

### 4.1 Local-first persistence and crash recovery

**[H]** Hevy states that saved routines, set logging, instructions, and previous performance work offline and sync automatically when reconnected. This is a first-party feature claim, not an independently tested durability guarantee. [Offline description](https://www.hevyapp.com/compare/lyfta/).

**[R] Persist continuously, not only on navigation/Finish/background events.** Store every semantic command and raw field edit in an ordered transactional local store. Background callbacks are opportunistic and cannot be the sole save mechanism.

Recovery procedure:

1. Open/migrate the local store transactionally; bind it to the authenticated/local account. Do not load a different user's active workout into this account.
2. Locate active, paused, or finishing sessions, including committed raw input drafts. Roll back incomplete transactions according to database guarantees.
3. Restore exact occurrence/set identities, order, valid metrics, invalid raw drafts, notes, source snapshot, and completed flags. Do not regenerate from the current routine.
4. Recompute clocks from persisted anchors; mark overdue rest timers expired, freeze paused stopwatches, and reconcile pending native reminders. Avoid replaying old completion sounds or personal-record celebrations.
5. Show Resume with the last committed state, start time, and elapsed estimate. Finishing sessions resume review with the stored candidate end time. Offer explicit discard rather than auto-completing abandoned workouts.
6. Return outbox entries left in `sending` to retryable pending after checking operation identity; an interrupted request may already have succeeded remotely.
7. Resume dependency-aware sync if authorized/connectivity is available. Never block Resume on a history refresh, asset download, or server login renewal.

The baseline uses one transactional database for active state and the outbox; a separate ad hoc key-value snapshot is not a substitute for atomic multi-row mutations. Use journaled transactional storage and verify the chosen durability settings during implementation. Disk full/corruption requires retaining readable data, reporting failure, and offering recovery/export; never silently clear the store or claim a failed write was saved.

### 4.2 Network dropouts and synchronization protocol

Connection loss changes sync state, not workout state. Starting a cached routine, searching a cached catalog, editing targets, completing sets, timers, and finishing must remain usable. Fresh remote catalog/library content and uncached media may be unavailable.

| Concern                        | Required policy                                                                                                                              |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Atomic enqueue                 | Save local aggregate revision and outbox operation together; there must be no saved workout with no retry path                               |
| Dependencies                   | Custom exercise creation before routine references; referenced definitions before completed workout; preserve operation graph across retries |
| Ordering                       | Serialize operations per aggregate; use `local_sequence` so slow earlier writes cannot overwrite later ones                                  |
| Delivery                       | At-least-once transport, deduplicated application by operation UUID and request hash; never claim network exactly-once delivery              |
| Retry                          | Bounded exponential backoff with jitter; respect server retry hints; retry on foreground/reconnect without busy looping                      |
| Acknowledgment                 | Mark only the acknowledged operation/revision as synced. Newer local edits remain pending                                                    |
| Authentication                 | Expired credentials pause remote delivery; local performance remains accessible to its bound account                                         |
| Validation/entitlement failure | Keep local data, mark blocked with actionable reason, and stop automatic retries until corrected                                             |
| Tombstones                     | Propagate archive/deletion revisions; a stale offline snapshot cannot resurrect deleted data silently                                        |
| Pull cursor                    | Advance a server change cursor only after applying its full batch atomically; deduplicate replayed events                                    |
| Completed history              | Show newly completed local sessions immediately, even while upload is pending                                                                |

**Server operation contract [R]:** validate authentication/ownership and the request hash, then atomically check/record `operation_id`, compare aggregate base version, apply the mutation, and save the canonical result. Repeating the same ID/body returns the same result; reusing an ID with a different body is rejected. A lost HTTP response therefore cannot duplicate a workout.

This contract describes Tracker's backend. Hevy's public API does not establish equivalent idempotency guarantees. An adapter to a service without an idempotency key must reconcile ambiguous writes before retrying; it cannot safely assume another `POST` is harmless.

### 4.3 Conflict and concurrent-device rules

- **Routine changed elsewhere while workout is active:** the session keeps its original snapshot. Its eventual routine-update operation uses a base revision and conflicts visibly if stale.
- **Two devices start offline:** keep distinct session UUIDs and both eventual completed workouts. Global single-active-workout enforcement is impossible while disconnected without sacrificing offline availability.
- **Same completed workout edited on two devices:** use revision conflicts; do not use blind last-write-wins for entire set arrays. Offer explicit review or retain a separate copy before replacing performance.
- **Catalog/custom definition changed during a session:** keep type/name snapshots; refresh noncritical media separately. Archived custom definitions remain readable in history.
- **Duplicate Save/Finish taps:** reuse the in-flight operation identity and disable duplicate submission feedback; database uniqueness is the final safeguard.
- **Account switch/logout:** flush pending local writes; identify unsynced workout data before switching; retain it under its original account. Never upload it as the next user or erase it as a side effect of session refresh.

### 4.4 Operational edge-case matrix

| Scenario                                                          | Defined result                                                                                                                                             |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Screen dims / navigate to exercise history                        | Session survives; clocks derive from stored anchors; mounted UI is disposable                                                                              |
| OS suspends or kills process                                      | Last committed edits recover; pending OS reminders are reconciled on return                                                                                |
| Force-stop / notification permission denied / battery restriction | Do not guarantee an audible alert; rest deadline remains recoverable and accurate subject to clock continuity                                              |
| Reboot mid-rest                                                   | Reconcile persisted deadline on launch; reschedule only if still future and platform allows; expired timer does not restart                                |
| Clock or timezone changes                                         | Timezone changes affect formatting only; clock discontinuity uses monotonic continuity where available, otherwise estimated recovery and editable duration |
| Complete two sets rapidly                                         | Commands execute in order; newer timer generation owns reminder; old callbacks/actions cannot replace it                                                   |
| Edit a completed set's reps/weight                                | Persist correction; update derived totals; do not start another rest timer                                                                                 |
| Unit switch mid-edit                                              | Commit/validate old-unit input before conversion or ask to resolve it; never reinterpret `100 lb` as `100 kg`                                              |
| Custom exercise archived while referenced                         | Hide from new selection; keep existing routine/history readable, require explicit replacement if it cannot be started                                      |
| Remove/reorder exercise during workout                            | Affect session structure only until explicit routine propagation; remove/cancel affected timer references consistently                                     |
| All sets unchecked / invalid required fields                      | Finish cannot save a performed workout; preserve draft and offer Continue or explicit Discard                                                              |
| Finish with some unchecked sets                                   | Save completed valid sets; retain structural snapshot; skipped work does not delete routine slots automatically                                            |
| Range target 8–12, actual 10 reps                                 | Store 10 actual reps; preserve 8–12 template target; no numeric target propagation for range occurrence                                                    |
| History request arrives after user edits input                    | Update Previous cells only; do not overwrite typed values                                                                                                  |
| Offline cache lacks full history                                  | Show cached data with coverage or unavailable status; do not assert no prior performance                                                                   |
| Routine update fails after workout saved                          | Workout remains completed/pending sync independently; retry/review only the routine operation                                                              |
| Optional media upload fails                                       | Text definition and workout remain usable; media retries separately                                                                                        |

### 4.5 Acceptance scenarios for implementation

These are behavior checks for the future engine, not tests added to the app in this documentation task.

1. Create a custom exercise offline, use it in a new routine, finish a workout, reconnect: all references survive and only one completed session exists remotely.
2. Add three exercises, reorder the third to first, restart the app before saving: recover the same order, occurrence IDs, notes, and set targets.
3. Start a routine, edit a set, mark it complete, kill/relaunch after local commit: recover values and completion without changing the routine or starting a fresh rest period.
4. Start 120 seconds rest, background for 90 seconds: approximately 30 seconds remain; returning after 150 seconds shows expiry rather than 120 seconds.
5. Add 15 seconds, then complete a different set: the prior notification is cancelled and only the new timer generation can alert.
6. Check a set whose next set is a dropset: no rest countdown starts under the specified execution-order rule.
7. Pause the overall stopwatch while a duration-set timer/rest timer exists: verify each independent clock follows its stated policy.
8. Show any-workout versus same-routine history using deliberately different prior sessions; switching scope changes Previous cells without changing current inputs.
9. Add a fifth set after a prior four-set performance: fifth Previous is empty. Copying another Previous cell changes inputs but leaves completion unchecked.
10. Finish with structural edits and Keep Original; separately toggle numeric routine updates. Validate that structural and value propagation remain independent and rep-range targets are retained.
11. Save offline, let the server accept upload, then drop its response: retry returns the same result without creating another workout.
12. Edit a routine on another device after starting: save the workout successfully and surface a routine revision conflict without data loss.
13. Simulate disk-write failure while typing/completing: UI reports unsaved local state and does not claim completion durability or schedule an uncommitted timer.
14. Delete/edit the latest completed workout: history cache invalidates and the next eligible performance becomes Previous with correct provenance.

### 4.6 Remaining reverse-engineering gaps

| Requested area                      | Evidence coverage                                                        | Remaining unknown about Hevy                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Default/custom exercise management  | Documented UI and recovered public schema                                | Native request payloads, ranking, catalog cache and ownership enforcement implementation           |
| Routine naming/selection/reordering | Documented workflow; ordered public routine representation               | Draft persistence, duplicate-exercise policy, transactions, default-set initialization             |
| Workout execution                   | Documented entry/save behavior; performed-set contract                   | Active-session mobile protocol, exact optimistic mutation handling, private schema                 |
| Rest/background timers              | Documented trigger, adjustments, dropset exception, lock-screen features | Native scheduling/services, simultaneous-timer semantics, force-stop/reboot behavior               |
| Previous values/history             | Documented scopes/copy behavior and public history fields                | Exact native query order, row alignment, duplicate-occurrence policy, cache coverage               |
| Crash recovery/offline conflicts    | Public offline feature claim                                             | Persistence durability, crash tests, idempotency, conflict resolution and multi-device consistency |

A later evidence pass can validate these gaps using a supplied app build/version, authorized test account, and iOS/Android devices: record the picker/save/start/set/finish flows, observe permitted network traffic, and test backgrounding, termination, airplane mode, clock changes, and ambiguous retries. Until then, sections labeled [R] are concrete implementation contracts for Tracker, not claims that Hevy uses those internals.
