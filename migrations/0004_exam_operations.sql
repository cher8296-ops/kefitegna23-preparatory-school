-- Exam-day attendance and incident records for K23 TSM.
CREATE TABLE IF NOT EXISTS exam_attendance (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK(status IN ('present','absent','identity_checked')),
  checked_by TEXT NOT NULL REFERENCES users(id),
  notes TEXT NOT NULL DEFAULT '',
  checked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(exam_id, student_id)
);
CREATE TABLE IF NOT EXISTS exam_incidents (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reported_by TEXT NOT NULL REFERENCES users(id),
  incident_type TEXT NOT NULL CHECK(incident_type IN ('technical','identity','conduct','accessibility','other')),
  severity TEXT NOT NULL CHECK(severity IN ('low','medium','high','critical')),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','investigating','resolved')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS exam_attendance_exam_idx ON exam_attendance(exam_id,status);
CREATE INDEX IF NOT EXISTS exam_incidents_exam_idx ON exam_incidents(exam_id,created_at DESC);
CREATE INDEX IF NOT EXISTS exam_incidents_status_idx ON exam_incidents(status,severity);
-- SQLite UNIQUE constraints permit multiple NULLs; enforce one school-wide assignment.
CREATE UNIQUE INDEX IF NOT EXISTS role_assignments_school_unique
  ON role_assignments(user_id,role_code,scope_type)
  WHERE scope_type='school' AND scope_id IS NULL;
