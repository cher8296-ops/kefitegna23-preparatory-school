-- Security/performance indexes. The canonical ai_usage and login_attempts
-- table definitions live in 0002_ai_and_grading.sql and match Worker queries.
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS exams_grade_status_idx ON exams(grade,status,opens_at,closes_at);
CREATE INDEX IF NOT EXISTS attempts_exam_status_idx ON attempts(exam_id,status);
