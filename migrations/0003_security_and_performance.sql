CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT PRIMARY KEY,
  window_started INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
-- The grade/status index is already created by 0002_security_ai_grading.sql.
-- Use a distinct name for this covering index to avoid migration collisions.
CREATE INDEX IF NOT EXISTS attempts_exam_status_submitted_idx ON attempts(exam_id,status,submitted_at);
CREATE INDEX IF NOT EXISTS attempts_exam_status_idx ON attempts(exam_id,status,submitted_at);
CREATE INDEX IF NOT EXISTS ai_usage_day_idx ON ai_usage(day_key);
