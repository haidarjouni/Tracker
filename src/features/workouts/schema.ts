export const routineSchema = `
  CREATE TABLE routine_folders (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    position INTEGER NOT NULL CHECK (position >= 0),
    expanded INTEGER NOT NULL DEFAULT 1 CHECK (expanded IN (0, 1)),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE routines (
    id TEXT PRIMARY KEY NOT NULL,
    folder_id TEXT REFERENCES routine_folders(id) ON DELETE SET NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    position INTEGER NOT NULL CHECK (position >= 0),
    revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
    archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX routine_group_order ON routines(archived, folder_id, position, id);
  CREATE INDEX routine_folder_order ON routine_folders(position, id);
  CREATE TABLE routine_preferences (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    my_routines_expanded INTEGER NOT NULL DEFAULT 1 CHECK (my_routines_expanded IN (0, 1))
  );
  INSERT INTO routine_preferences (id) VALUES (1);
`;
