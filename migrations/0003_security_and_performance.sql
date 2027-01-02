-- login_attempts is defined once in 0002_ai_and_grading.sql using the
-- login_key/failed_count/blocked_until columns consumed by the Worker.
CREATE INDEX IF NOT EXISTS attempts_exam_status_submitted_idx ON attempts(exam_id,status,submitted_at);
CREATE INDEX IF NOT EXISTS ai_usage_day_idx ON ai_usage(day_key);
