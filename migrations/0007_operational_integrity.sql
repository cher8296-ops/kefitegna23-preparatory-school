-- K23 TSM operational integrity: enforce invariants on updates as well as inserts.
PRAGMA foreign_keys = ON;

CREATE TRIGGER IF NOT EXISTS exam_registration_capacity_update
BEFORE UPDATE OF session_id,status ON exam_registrations
WHEN NEW.session_id IS NOT NULL
 AND NEW.status IN ('registered','confirmed')
 AND (SELECT capacity FROM exam_sessions WHERE id=NEW.session_id) IS NOT NULL
 AND (SELECT COUNT(*) FROM exam_registrations
      WHERE session_id=NEW.session_id AND status IN ('registered','confirmed') AND id<>OLD.id)
     >= (SELECT capacity FROM exam_sessions WHERE id=NEW.session_id)
BEGIN
  SELECT RAISE(ABORT, 'exam session capacity reached');
END;

CREATE TRIGGER IF NOT EXISTS exam_registration_session_exam_update
BEFORE UPDATE OF exam_id,session_id ON exam_registrations
WHEN NEW.session_id IS NOT NULL
 AND NOT EXISTS(SELECT 1 FROM exam_sessions WHERE id=NEW.session_id AND exam_id=NEW.exam_id)
BEGIN
  SELECT RAISE(ABORT, 'session does not belong to examination');
END;

CREATE TRIGGER IF NOT EXISTS exam_registration_grade_update
BEFORE UPDATE OF exam_id,student_id ON exam_registrations
WHEN NOT EXISTS(
  SELECT 1 FROM exams e JOIN users u ON u.id=NEW.student_id
  WHERE e.id=NEW.exam_id AND e.grade=u.grade AND u.role='student' AND u.active=1
)
BEGIN
  SELECT RAISE(ABORT, 'candidate is not eligible for examination grade');
END;

CREATE TRIGGER IF NOT EXISTS exam_session_no_venue_overlap_update
BEFORE UPDATE OF venue_id,starts_at,ends_at,status ON exam_sessions
WHEN NEW.venue_id IS NOT NULL AND NEW.status<>'cancelled'
 AND EXISTS(
  SELECT 1 FROM exam_sessions s
  WHERE s.id<>OLD.id AND s.venue_id=NEW.venue_id AND s.status<>'cancelled'
    AND s.starts_at<NEW.ends_at AND s.ends_at>NEW.starts_at
 )
BEGIN
  SELECT RAISE(ABORT, 'venue has an overlapping session');
END;

CREATE INDEX IF NOT EXISTS exam_appeals_attempt_idx ON exam_appeals(attempt_id,status);
CREATE INDEX IF NOT EXISTS exam_attendance_student_idx ON exam_attendance(student_id,exam_id);
CREATE INDEX IF NOT EXISTS exam_registrations_session_status_idx ON exam_registrations(session_id,status);
