ALTER TABLE attempts ADD COLUMN graded_by TEXT REFERENCES users(id);
ALTER TABLE attempts ADD COLUMN graded_at INTEGER;
ALTER TABLE attempts ADD COLUMN teacher_feedback TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS ai_usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_key TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(user_id, day_key)
);

CREATE TABLE IF NOT EXISTS login_attempts (
  login_key TEXT PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  window_started INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL DEFAULT 0
);
