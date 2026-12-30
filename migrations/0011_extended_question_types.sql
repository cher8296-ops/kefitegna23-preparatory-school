-- Add AAU-described objective formats while preserving existing question history and item analysis.
PRAGMA defer_foreign_keys = ON;

CREATE TABLE _k23_questions_backup AS SELECT * FROM questions;
CREATE TABLE _k23_question_versions_backup AS SELECT * FROM question_versions;
CREATE TABLE _k23_exam_item_analysis_backup AS SELECT * FROM exam_item_analysis;

DROP TABLE question_versions;
DROP TABLE exam_item_analysis;
DROP TABLE questions;

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  prompt TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK(question_type IN ('mcq','true_false','short_answer','fill_blank','matching')),
  options_json TEXT,
  correct_answer TEXT,
  points REAL NOT NULL DEFAULT 1,
  topic TEXT NOT NULL DEFAULT '',
  cognitive_level TEXT NOT NULL DEFAULT 'understand' CHECK(cognitive_level IN ('remember','understand','apply','analyze','evaluate','create')),
  response_config_json TEXT NOT NULL DEFAULT '{}'
);
INSERT INTO questions(id,exam_id,position,prompt,question_type,options_json,correct_answer,points,topic,cognitive_level,response_config_json)
SELECT id,exam_id,position,prompt,question_type,options_json,correct_answer,points,topic,cognitive_level,response_config_json FROM _k23_questions_backup;

CREATE TABLE question_versions (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  changed_by TEXT NOT NULL REFERENCES users(id),
  changed_at INTEGER NOT NULL,
  UNIQUE(question_id, version_number)
);
INSERT INTO question_versions SELECT * FROM _k23_question_versions_backup;

CREATE TABLE exam_item_analysis (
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
INSERT INTO exam_item_analysis SELECT * FROM _k23_exam_item_analysis_backup;
CREATE INDEX IF NOT EXISTS questions_exam_idx ON questions(exam_id,position);
CREATE INDEX IF NOT EXISTS item_analysis_exam_idx ON exam_item_analysis(exam_id,calculated_at DESC);

DROP TABLE _k23_question_versions_backup;
DROP TABLE _k23_exam_item_analysis_backup;
DROP TABLE _k23_questions_backup;

CREATE TABLE _k23_question_bank_backup AS SELECT * FROM question_bank_items;
DROP TABLE question_bank_items;
CREATE TABLE question_bank_items (
  id TEXT PRIMARY KEY,
  created_by TEXT NOT NULL REFERENCES users(id),
  subject TEXT NOT NULL,
  grade TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT '',
  learning_outcome TEXT NOT NULL DEFAULT '',
  cognitive_level TEXT NOT NULL DEFAULT 'understand'
    CHECK(cognitive_level IN ('remember','understand','apply','analyze','evaluate','create')),
  difficulty_level TEXT NOT NULL DEFAULT 'medium'
    CHECK(difficulty_level IN ('easy','medium','hard')),
  question_type TEXT NOT NULL
    CHECK(question_type IN ('mcq','true_false','short_answer','fill_blank','matching')),
  prompt TEXT NOT NULL CHECK(length(prompt) BETWEEN 1 AND 5000),
  options_json TEXT,
  correct_answer TEXT,
  response_config_json TEXT NOT NULL DEFAULT '{}',
  points REAL NOT NULL CHECK(points > 0 AND points <= 1000),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK(status IN ('draft','approved','changes_required','retired')),
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at INTEGER,
  review_notes TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
INSERT INTO question_bank_items(id,created_by,subject,grade,topic,learning_outcome,cognitive_level,difficulty_level,question_type,prompt,options_json,correct_answer,points,status,reviewed_by,reviewed_at,review_notes,created_at,updated_at)
SELECT id,created_by,subject,grade,topic,learning_outcome,cognitive_level,difficulty_level,question_type,prompt,options_json,correct_answer,points,status,reviewed_by,reviewed_at,review_notes,created_at,updated_at FROM _k23_question_bank_backup;
CREATE INDEX question_bank_filter_idx
  ON question_bank_items(subject,grade,topic,status,cognitive_level,difficulty_level);
CREATE INDEX question_bank_author_idx
  ON question_bank_items(created_by,created_at DESC);
DROP TABLE _k23_question_bank_backup;
