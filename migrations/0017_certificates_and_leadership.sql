-- K23 certificate lifecycle and public verification.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS certificate_requests (
 id TEXT PRIMARY KEY,
 request_no TEXT NOT NULL UNIQUE,
 student_id TEXT NOT NULL REFERENCES users(id),
 certificate_type TEXT NOT NULL CHECK(certificate_type IN ('enrollment','completion','academic_record','good_standing','other')),
 purpose TEXT NOT NULL CHECK(length(purpose) BETWEEN 5 AND 500),
 status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','under_review','approved','rejected','issued')),
 reviewer_note TEXT NOT NULL DEFAULT '' CHECK(length(reviewer_note)<=2000),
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
 certificate_no TEXT NOT NULL UNIQUE,
 verification_code_hash TEXT NOT NULL UNIQUE,
 student_id TEXT NOT NULL REFERENCES users(id),
 certificate_type TEXT NOT NULL,
 issued_by TEXT NOT NULL REFERENCES users(id),
 issued_at INTEGER NOT NULL,
 revoked_at INTEGER,
 revoke_reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS issued_certificates_student_idx ON issued_certificates(student_id,issued_at DESC);
CREATE TABLE IF NOT EXISTS school_leadership (
 id TEXT PRIMARY KEY,
 full_name TEXT NOT NULL CHECK(length(full_name) BETWEEN 2 AND 180),
 role_en TEXT NOT NULL,
 role_om TEXT NOT NULL DEFAULT '',
 role_am TEXT NOT NULL DEFAULT '',
 biography_en TEXT NOT NULL DEFAULT '',
 biography_om TEXT NOT NULL DEFAULT '',
 biography_am TEXT NOT NULL DEFAULT '',
 display_order INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
 created_by TEXT NOT NULL REFERENCES users(id),
 updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS school_leadership_public_idx ON school_leadership(status,display_order);
