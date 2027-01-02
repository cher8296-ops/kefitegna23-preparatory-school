-- Record candidate review of the exact published examination version before starting.
CREATE TABLE IF NOT EXISTS exam_acknowledgements (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_version INTEGER NOT NULL,
  content_checksum TEXT NOT NULL,
  acknowledged_at INTEGER NOT NULL,
  UNIQUE(exam_id, student_id)
);
CREATE INDEX IF NOT EXISTS exam_acknowledgements_student_idx
  ON exam_acknowledgements(student_id, acknowledged_at DESC);
