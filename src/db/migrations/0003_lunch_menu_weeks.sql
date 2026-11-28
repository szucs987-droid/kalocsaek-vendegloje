CREATE TABLE IF NOT EXISTS lunch_menu_weeks (
  week_start     TEXT PRIMARY KEY,
  draft_json     TEXT NOT NULL CHECK (json_valid(draft_json)),
  published_json TEXT CHECK (published_json IS NULL OR json_valid(published_json)),
  revision       INTEGER NOT NULL DEFAULT 1,
  published_at   TEXT
);
