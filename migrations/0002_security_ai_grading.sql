-- Additional operational safeguards. Grading columns and the daily AI quota table
-- are created by 0002_ai_and_grading.sql; do not add them a second time.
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
