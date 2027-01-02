-- AAU-inspired exam-day session control, candidate background declarations and one-time access codes.
-- This is an original K23 workflow. Existing exams retain compatibility until the new controls are enabled.
PRAGMA foreign_keys = ON;

ALTER TABLE exams ADD COLUMN session_unlock_required INTEGER NOT NULL DEFAULT 0 CHECK(session_unlock_required IN (0,1));
ALTER TABLE exams ADD COLUMN background_information_required INTEGER NOT NULL DEFAULT 0 CHECK(background_information_required IN (0,1));

CREATE TABLE IF NOT EXISTS exam_session_controls (
  exam_id TEXT PRIMARY KEY REFERENCES exams(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'locked' CHECK(status IN ('locked','open','paused','closed')),
  changed_by TEXT NOT NULL REFERENCES users(id),
  changed_at INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '' CHECK(length(note) <= 500)
);
CREATE INDEX IF NOT EXISTS exam_session_controls_status_idx
  ON exam_session_controls(status,changed_at);

CREATE TABLE IF NOT EXISTS exam_background_responses (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  response_json TEXT NOT NULL CHECK(json_valid(response_json)),
  submitted_at INTEGER NOT NULL,
  UNIQUE(exam_id,student_id)
);
CREATE INDEX IF NOT EXISTS exam_background_student_idx
  ON exam_background_responses(student_id,submitted_at DESC);

CREATE TABLE IF NOT EXISTS exam_access_codes (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  issued_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  UNIQUE(exam_id,student_id)
);
CREATE INDEX IF NOT EXISTS exam_access_codes_expiry_idx
  ON exam_access_codes(exam_id,expires_at,used_at);
