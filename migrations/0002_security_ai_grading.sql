-- Operational safeguards, teacher grading and AI tutor usage metering.
ALTER TABLE attempts ADD COLUMN teacher_feedback TEXT;
ALTER TABLE attempts ADD COLUMN graded_by TEXT REFERENCES users(id);
ALTER TABLE attempts ADD COLUMN graded_at INTEGER;
CREATE TABLE IF NOT EXISTS auth_throttle (
  throttle_key TEXT PRIMARY KEY,
  window_started INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ai_usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  window_started INTEGER NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(user_id, window_started)
);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS exams_grade_status_idx ON exams(grade,status,opens_at,closes_at);
CREATE INDEX IF NOT EXISTS attempts_exam_status_idx ON attempts(exam_id,status);
