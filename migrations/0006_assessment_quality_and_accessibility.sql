-- K23 TSM phase 2: assessment quality, candidate accommodations, feedback and auditability.
PRAGMA foreign_keys = ON;

ALTER TABLE exams ADD COLUMN randomize_questions INTEGER NOT NULL DEFAULT 0 CHECK(randomize_questions IN (0,1));
ALTER TABLE exams ADD COLUMN identity_check_required INTEGER NOT NULL DEFAULT 0 CHECK(identity_check_required IN (0,1));
ALTER TABLE exams ADD COLUMN results_release_mode TEXT NOT NULL DEFAULT 'after_grading' CHECK(results_release_mode IN ('immediate_objective','after_all_sessions','after_grading'));
ALTER TABLE questions ADD COLUMN topic TEXT NOT NULL DEFAULT '';
ALTER TABLE questions ADD COLUMN cognitive_level TEXT NOT NULL DEFAULT 'understand' CHECK(cognitive_level IN ('remember','understand','apply','analyze','evaluate','create'));
ALTER TABLE questions ADD COLUMN response_config_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE attempts ADD COLUMN accommodation_minutes INTEGER NOT NULL DEFAULT 0 CHECK(accommodation_minutes BETWEEN 0 AND 120);
ALTER TABLE attempts ADD COLUMN question_order_json TEXT NOT NULL DEFAULT '[]';

CREATE TABLE IF NOT EXISTS exam_blueprint_sections (
  id TEXT PRIMARY KEY,
  blueprint_id TEXT NOT NULL REFERENCES exam_blueprints(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  learning_outcome TEXT NOT NULL DEFAULT '',
  cognitive_level TEXT NOT NULL DEFAULT 'understand' CHECK(cognitive_level IN ('remember','understand','apply','analyze','evaluate','create')),
  target_items INTEGER NOT NULL CHECK(target_items > 0),
  target_points REAL NOT NULL CHECK(target_points > 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS blueprint_sections_idx ON exam_blueprint_sections(blueprint_id,topic,cognitive_level);

CREATE TABLE IF NOT EXISTS exam_accommodations (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  extra_time_minutes INTEGER NOT NULL DEFAULT 0 CHECK(extra_time_minutes BETWEEN 0 AND 120),
  accessible_instructions TEXT NOT NULL DEFAULT '',
  assistive_technology TEXT NOT NULL DEFAULT '',
  approved_reason TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL REFERENCES users(id),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(exam_id,student_id)
);
CREATE INDEX IF NOT EXISTS exam_accommodations_lookup_idx ON exam_accommodations(exam_id,student_id,active);

CREATE TABLE IF NOT EXISTS exam_feedback (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  technical_issue INTEGER NOT NULL DEFAULT 0 CHECK(technical_issue IN (0,1)),
  comments TEXT NOT NULL DEFAULT '',
  submitted_at INTEGER NOT NULL,
  UNIQUE(attempt_id,student_id)
);
CREATE INDEX IF NOT EXISTS exam_feedback_exam_idx ON exam_feedback(exam_id,submitted_at DESC);

CREATE TABLE IF NOT EXISTS exam_archives (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL UNIQUE REFERENCES exams(id) ON DELETE RESTRICT,
  snapshot_json TEXT NOT NULL,
  checksum TEXT NOT NULL,
  archived_by TEXT NOT NULL REFERENCES users(id),
  archived_at INTEGER NOT NULL,
  retention_until INTEGER
);

CREATE TABLE IF NOT EXISTS exam_item_analysis (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  response_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  difficulty_index REAL,
  discrimination_index REAL,
  calculated_at INTEGER NOT NULL,
  UNIQUE(exam_id,question_id)
);
CREATE INDEX IF NOT EXISTS item_analysis_exam_idx ON exam_item_analysis(exam_id,calculated_at DESC);

CREATE TABLE IF NOT EXISTS exam_appeal_history (
  id TEXT PRIMARY KEY,
  appeal_id TEXT NOT NULL REFERENCES exam_appeals(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  reviewer_id TEXT REFERENCES users(id),
  decision TEXT NOT NULL DEFAULT '',
  changed_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS appeal_history_idx ON exam_appeal_history(appeal_id,changed_at);

CREATE TABLE IF NOT EXISTS exam_incident_history (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES exam_incidents(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by TEXT REFERENCES users(id),
  changed_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS incident_history_idx ON exam_incident_history(incident_id,changed_at);

CREATE TRIGGER IF NOT EXISTS exam_appeal_status_history
AFTER UPDATE OF status ON exam_appeals
WHEN OLD.status <> NEW.status
BEGIN
  INSERT INTO exam_appeal_history(id,appeal_id,old_status,new_status,reviewer_id,decision,changed_at)
  VALUES(lower(hex(randomblob(16))),NEW.id,OLD.status,NEW.status,NEW.reviewer_id,NEW.decision,COALESCE(NEW.reviewed_at,unixepoch()));
END;

CREATE TRIGGER IF NOT EXISTS exam_incident_status_history
AFTER UPDATE OF status ON exam_incidents
WHEN OLD.status <> NEW.status
BEGIN
  INSERT INTO exam_incident_history(id,incident_id,old_status,new_status,changed_by,changed_at)
  VALUES(lower(hex(randomblob(16))),NEW.id,OLD.status,NEW.status,NULL,unixepoch());
END;
