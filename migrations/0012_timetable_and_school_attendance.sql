-- School timetable, attendance register and operational reporting.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS timetable_events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 180),
  subject TEXT NOT NULL CHECK(length(subject) BETWEEN 1 AND 120),
  grade TEXT NOT NULL CHECK(length(grade) BETWEEN 1 AND 40),
  section TEXT NOT NULL DEFAULT '' CHECK(length(section) <= 40),
  teacher_id TEXT REFERENCES users(id),
  room TEXT NOT NULL DEFAULT '' CHECK(length(room) <= 120),
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 1 AND 7),
  starts_at TEXT NOT NULL CHECK(starts_at GLOB '[0-2][0-9]:[0-5][0-9]'),
  ends_at TEXT NOT NULL CHECK(ends_at GLOB '[0-2][0-9]:[0-5][0-9]' AND ends_at > starts_at),
  effective_from TEXT NOT NULL CHECK(length(effective_from) = 10),
  effective_to TEXT NOT NULL CHECK(length(effective_to) = 10 AND effective_to >= effective_from),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','cancelled')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS timetable_grade_day_idx
  ON timetable_events(grade,section,weekday,status,starts_at);
CREATE INDEX IF NOT EXISTS timetable_teacher_day_idx
  ON timetable_events(teacher_id,weekday,status,starts_at);

CREATE TABLE IF NOT EXISTS school_attendance (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id),
  attendance_date TEXT NOT NULL CHECK(length(attendance_date) = 10),
  grade TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN ('present','absent','late','excused')),
  note TEXT NOT NULL DEFAULT '' CHECK(length(note) <= 500),
  recorded_by TEXT NOT NULL REFERENCES users(id),
  recorded_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(student_id,attendance_date)
);
CREATE INDEX IF NOT EXISTS school_attendance_date_class_idx
  ON school_attendance(attendance_date,grade,section,status);
CREATE INDEX IF NOT EXISTS school_attendance_student_idx
  ON school_attendance(student_id,attendance_date DESC);
