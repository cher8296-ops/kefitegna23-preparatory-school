-- AAU-inspired pre-test readiness and trial-run evidence for K23.
-- Readiness is a staff attestation checklist; it is not proof of external Safe Exam Browser installation.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS exam_site_readiness (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL UNIQUE REFERENCES exams(id) ON DELETE CASCADE,
  room_name TEXT NOT NULL DEFAULT '' CHECK(length(room_name)<=160),
  checklist_json TEXT NOT NULL CHECK(json_valid(checklist_json)),
  status TEXT NOT NULL CHECK(status IN ('incomplete','ready')),
  notes TEXT NOT NULL DEFAULT '' CHECK(length(notes)<=1500),
  checked_by TEXT NOT NULL REFERENCES users(id),
  checked_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS exam_site_readiness_status_idx
  ON exam_site_readiness(status,checked_at DESC);
