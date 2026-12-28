CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT PRIMARY KEY,
  window_started INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS exams_grade_status_idx ON exams(grade,status,opens_at,closes_at);
CREATE INDEX IF NOT EXISTS attempts_exam_status_idx ON attempts(exam_id,status,submitted_at);
CREATE INDEX IF NOT EXISTS ai_usage_day_idx ON ai_usage(day_key);
