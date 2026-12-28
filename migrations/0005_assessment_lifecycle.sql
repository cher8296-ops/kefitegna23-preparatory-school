-- K23 TSM assessment lifecycle: blueprint, scheduling, venues, registration,
-- immutable published snapshots, question history and candidate appeals.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS exam_blueprints (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  total_points REAL NOT NULL DEFAULT 0 CHECK(total_points >= 0),
  pass_mark_percent REAL NOT NULL DEFAULT 50 CHECK(pass_mark_percent BETWEEN 0 AND 100),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exam_venues (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  capacity INTEGER NOT NULL CHECK(capacity > 0),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exam_sessions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  venue_id TEXT REFERENCES exam_venues(id),
  session_name TEXT NOT NULL DEFAULT 'Main session',
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  capacity INTEGER CHECK(capacity IS NULL OR capacity > 0),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','open','completed','cancelled')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS exam_registrations (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT REFERENCES exam_sessions(id),
  status TEXT NOT NULL DEFAULT 'registered' CHECK(status IN ('registered','confirmed','withdrawn','disqualified')),
  registered_by TEXT NOT NULL REFERENCES users(id),
  registered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(exam_id, student_id)
);

CREATE TABLE IF NOT EXISTS exam_versions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  checksum TEXT NOT NULL,
  published_by TEXT NOT NULL REFERENCES users(id),
  published_at INTEGER NOT NULL,
  UNIQUE(exam_id, version_number)
);

CREATE TABLE IF NOT EXISTS question_versions (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  changed_by TEXT NOT NULL REFERENCES users(id),
  changed_at INTEGER NOT NULL,
  UNIQUE(question_id, version_number)
);

CREATE TABLE IF NOT EXISTS exam_appeals (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL CHECK(length(reason) BETWEEN 10 AND 3000),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','under_review','upheld','rejected','closed')),
  reviewer_id TEXT REFERENCES users(id),
  decision TEXT NOT NULL DEFAULT '',
  submitted_at INTEGER NOT NULL,
  reviewed_at INTEGER,
  UNIQUE(attempt_id, student_id)
);

CREATE TABLE IF NOT EXISTS exam_moderation (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  moderator_id TEXT NOT NULL REFERENCES users(id),
  outcome TEXT NOT NULL CHECK(outcome IN ('approved','changes_required','rejected')),
  notes TEXT NOT NULL DEFAULT '',
  reviewed_at INTEGER NOT NULL
);

-- Database-enforced invariants protect capacity and prevent cross-exam session booking.
CREATE TRIGGER IF NOT EXISTS exam_registration_capacity_insert
BEFORE INSERT ON exam_registrations
WHEN NEW.session_id IS NOT NULL
 AND NEW.status IN ('registered','confirmed')
 AND (SELECT capacity FROM exam_sessions WHERE id=NEW.session_id) IS NOT NULL
 AND (SELECT COUNT(*) FROM exam_registrations WHERE session_id=NEW.session_id AND status IN ('registered','confirmed'))
     >= (SELECT capacity FROM exam_sessions WHERE id=NEW.session_id)
BEGIN
  SELECT RAISE(ABORT, 'exam session capacity reached');
END;

CREATE TRIGGER IF NOT EXISTS exam_registration_session_exam_insert
BEFORE INSERT ON exam_registrations
WHEN NEW.session_id IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM exam_sessions WHERE id=NEW.session_id AND exam_id=NEW.exam_id)
BEGIN
  SELECT RAISE(ABORT, 'session does not belong to examination');
END;

CREATE TRIGGER IF NOT EXISTS exam_registration_grade_insert
BEFORE INSERT ON exam_registrations
WHEN NOT EXISTS(
  SELECT 1 FROM exams e JOIN users u ON u.id=NEW.student_id
  WHERE e.id=NEW.exam_id AND e.grade=u.grade AND u.role='student' AND u.active=1
)
BEGIN
  SELECT RAISE(ABORT, 'candidate is not eligible for examination grade');
END;

CREATE TRIGGER IF NOT EXISTS exam_session_no_venue_overlap_insert
BEFORE INSERT ON exam_sessions
WHEN NEW.venue_id IS NOT NULL AND NEW.status<>'cancelled'
 AND EXISTS(SELECT 1 FROM exam_sessions s WHERE s.venue_id=NEW.venue_id AND s.status<>'cancelled' AND s.starts_at<NEW.ends_at AND s.ends_at>NEW.starts_at)
BEGIN
  SELECT RAISE(ABORT, 'venue has an overlapping session');
END;

CREATE INDEX IF NOT EXISTS exam_sessions_exam_time_idx ON exam_sessions(exam_id,starts_at,ends_at);
CREATE INDEX IF NOT EXISTS exam_sessions_venue_time_idx ON exam_sessions(venue_id,starts_at,ends_at);
CREATE INDEX IF NOT EXISTS exam_registrations_exam_status_idx ON exam_registrations(exam_id,status);
CREATE INDEX IF NOT EXISTS exam_registrations_student_idx ON exam_registrations(student_id,registered_at DESC);
CREATE INDEX IF NOT EXISTS exam_versions_exam_idx ON exam_versions(exam_id,version_number DESC);
CREATE INDEX IF NOT EXISTS question_versions_question_idx ON question_versions(question_id,version_number DESC);
CREATE INDEX IF NOT EXISTS exam_appeals_status_idx ON exam_appeals(status,submitted_at);
CREATE INDEX IF NOT EXISTS exam_moderation_exam_idx ON exam_moderation(exam_id,reviewed_at DESC);

ALTER TABLE exams ADD COLUMN blueprint_id TEXT REFERENCES exam_blueprints(id);
ALTER TABLE exams ADD COLUMN version_number INTEGER NOT NULL DEFAULT 1;
ALTER TABLE exams ADD COLUMN registration_required INTEGER NOT NULL DEFAULT 0 CHECK(registration_required IN (0,1));
ALTER TABLE attempts ADD COLUMN session_id TEXT REFERENCES exam_sessions(id);
