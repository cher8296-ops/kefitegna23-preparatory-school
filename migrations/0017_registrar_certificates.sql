-- K23 registrar-controlled certificate requests and public verification.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS certificate_requests (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id),
  certificate_type TEXT NOT NULL CHECK(certificate_type IN ('enrolment','completion','transcript','good_standing','other')),
  purpose TEXT NOT NULL CHECK(length(purpose) BETWEEN 5 AND 1000),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','under_review','approved','rejected','issued')),
  student_note TEXT NOT NULL DEFAULT '' CHECK(length(student_note)<=1000),
  registrar_note TEXT NOT NULL DEFAULT '' CHECK(length(registrar_note)<=2000),
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS certificate_requests_student_idx ON certificate_requests(student_id,created_at DESC);
CREATE INDEX IF NOT EXISTS certificate_requests_status_idx ON certificate_requests(status,created_at DESC);

CREATE TABLE IF NOT EXISTS issued_certificates (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE REFERENCES certificate_requests(id),
  student_id TEXT NOT NULL REFERENCES users(id),
  certificate_no TEXT NOT NULL UNIQUE,
  verification_code TEXT NOT NULL UNIQUE,
  certificate_type TEXT NOT NULL,
  issued_by TEXT NOT NULL REFERENCES users(id),
  issued_at INTEGER NOT NULL,
  revoked_at INTEGER,
  revocation_reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS issued_certificates_student_idx ON issued_certificates(student_id,issued_at DESC);
CREATE INDEX IF NOT EXISTS issued_certificates_verify_idx ON issued_certificates(verification_code,revoked_at);
