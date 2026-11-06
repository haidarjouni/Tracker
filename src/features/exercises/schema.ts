export const exerciseSchema = `
  CREATE TABLE exercises (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    equipment TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('weight_reps', 'bodyweight_reps', 'weighted_bodyweight', 'assisted_bodyweight', 'duration', 'weight_duration', 'distance_duration', 'weight_distance')),
    primary_muscle TEXT NOT NULL CHECK (length(primary_muscle) > 0),
    instructions TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(instructions)),
    asset_key TEXT,
    photo_path TEXT,
    is_custom INTEGER NOT NULL CHECK (is_custom IN (0, 1)),
    is_unilateral INTEGER NOT NULL DEFAULT 0 CHECK (is_unilateral IN (0, 1)),
    archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
    catalog_version INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    CHECK ((is_custom = 0 AND catalog_version IS NOT NULL AND photo_path IS NULL) OR (is_custom = 1 AND catalog_version IS NULL AND asset_key IS NULL))
  );
  CREATE TABLE exercise_muscles (
    exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    muscle TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('primary', 'secondary')),
    position INTEGER NOT NULL CHECK (position >= 0),
    PRIMARY KEY (exercise_id, muscle)
  );
  CREATE UNIQUE INDEX exercise_one_primary ON exercise_muscles(exercise_id) WHERE role = 'primary';
  CREATE INDEX exercise_muscle_lookup ON exercise_muscles(muscle, exercise_id);
  CREATE INDEX exercise_list_order ON exercises(archived, name COLLATE NOCASE, id);
  CREATE INDEX exercise_equipment_lookup ON exercises(equipment, archived);
  CREATE TABLE exercise_preferences (
    exercise_id TEXT PRIMARY KEY NOT NULL REFERENCES exercises(id),
    unit TEXT CHECK (unit IS NULL OR unit IN ('kg', 'lb'))
  );
  CREATE TABLE exercise_recent_views (
    exercise_id TEXT PRIMARY KEY NOT NULL REFERENCES exercises(id),
    viewed_at INTEGER NOT NULL
  );
  CREATE INDEX exercise_recent_order ON exercise_recent_views(viewed_at DESC, exercise_id);
  CREATE TABLE exercise_catalog_metadata (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    version INTEGER NOT NULL,
    revision TEXT NOT NULL
  );
  CREATE TRIGGER custom_exercise_mode_immutable
  BEFORE UPDATE OF mode ON exercises
  WHEN OLD.is_custom = 1 AND NEW.mode != OLD.mode
  BEGIN
    SELECT RAISE(ABORT, 'Tracking mode cannot change after first save.');
  END;
`;
