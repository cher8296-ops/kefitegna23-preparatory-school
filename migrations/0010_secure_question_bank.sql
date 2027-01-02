-- Secure reusable item bank with independent review and exam assembly.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS question_bank_items (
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
    CHECK(question_type IN ('mcq','true_false','short_answer')),
  prompt TEXT NOT NULL CHECK(length(prompt) BETWEEN 1 AND 5000),
  options_json TEXT,
  correct_answer TEXT,
  points REAL NOT NULL CHECK(points > 0 AND points <= 1000),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK(status IN ('draft','approved','changes_required','retired')),
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at INTEGER,
  review_notes TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS question_bank_filter_idx
  ON question_bank_items(subject,grade,topic,status,cognitive_level,difficulty_level);
CREATE INDEX IF NOT EXISTS question_bank_author_idx
  ON question_bank_items(created_by,created_at DESC);
