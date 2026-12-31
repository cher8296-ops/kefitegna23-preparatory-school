-- K23 public services, admissions, CMS, helpdesk and guardian portal foundation.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admission_applications (
  id TEXT PRIMARY KEY,
  application_no TEXT NOT NULL UNIQUE,
  access_code_hash TEXT NOT NULL,
  applicant_name TEXT NOT NULL CHECK(length(applicant_name) BETWEEN 2 AND 180),
  date_of_birth TEXT,
  applicant_phone TEXT NOT NULL CHECK(length(applicant_phone) BETWEEN 7 AND 30),
  applicant_email TEXT,
  applied_grade TEXT NOT NULL CHECK(applied_grade IN ('11','12')),
  stream TEXT NOT NULL CHECK(stream IN ('natural_science','social_science')),
  previous_school TEXT NOT NULL DEFAULT '' CHECK(length(previous_school)<=180),
  guardian_name TEXT NOT NULL CHECK(length(guardian_name) BETWEEN 2 AND 180),
  guardian_phone TEXT NOT NULL CHECK(length(guardian_phone) BETWEEN 7 AND 30),
  guardian_email TEXT,
  document_manifest_json TEXT NOT NULL DEFAULT '[]',
  consent_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','under_review','documents_required','eligible','waitlisted','accepted','rejected','withdrawn')),
  reviewer_note TEXT NOT NULL DEFAULT '' CHECK(length(reviewer_note)<=2000),
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admission_status_idx ON admission_applications(status,created_at DESC);
CREATE INDEX IF NOT EXISTS admission_phone_idx ON admission_applications(applicant_phone,created_at DESC);

CREATE TABLE IF NOT EXISTS public_pages (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_om TEXT NOT NULL DEFAULT '',
  title_am TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_om TEXT NOT NULL DEFAULT '',
  body_am TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  created_by TEXT NOT NULL REFERENCES users(id),
  updated_by TEXT NOT NULL REFERENCES users(id),
  published_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS public_pages_status_idx ON public_pages(status,updated_at DESC);

CREATE TABLE IF NOT EXISTS public_announcements (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_om TEXT NOT NULL DEFAULT '',
  title_am TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_om TEXT NOT NULL DEFAULT '',
  body_am TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'notice' CHECK(category IN ('news','notice','event','admission','academic')),
  priority INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  starts_at INTEGER,
  ends_at INTEGER,
  created_by TEXT NOT NULL REFERENCES users(id),
  published_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS public_announcements_public_idx ON public_announcements(status,starts_at DESC,priority DESC);

CREATE TABLE IF NOT EXISTS school_events (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_om TEXT NOT NULL DEFAULT '',
  title_am TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_om TEXT NOT NULL DEFAULT '',
  description_am TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL DEFAULT '',
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','cancelled')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  CHECK(ends_at>starts_at)
);
CREATE INDEX IF NOT EXISTS school_events_public_idx ON school_events(status,starts_at);

CREATE TABLE IF NOT EXISTS resource_library (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_om TEXT NOT NULL DEFAULT '',
  title_am TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_om TEXT NOT NULL DEFAULT '',
  description_am TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK(category IN ('policy','publication','curriculum','form','report','library','other')),
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK(file_size BETWEEN 1 AND 20971520),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','students','staff')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  uploaded_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS resource_library_public_idx ON resource_library(status,visibility,category,created_at DESC);

CREATE TABLE IF NOT EXISTS guardian_accounts (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  last_login_at INTEGER
);
CREATE TABLE IF NOT EXISTS guardian_sessions (
  token_hash TEXT PRIMARY KEY,
  guardian_id TEXT NOT NULL REFERENCES guardian_accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS guardian_sessions_expiry_idx ON guardian_sessions(expires_at);
CREATE TABLE IF NOT EXISTS student_guardians (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  guardian_id TEXT NOT NULL REFERENCES guardian_accounts(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL DEFAULT 'parent' CHECK(relationship IN ('mother','father','guardian','other')),
  can_view_attendance INTEGER NOT NULL DEFAULT 1 CHECK(can_view_attendance IN (0,1)),
  can_view_results INTEGER NOT NULL DEFAULT 1 CHECK(can_view_results IN (0,1)),
  consent_verified_at INTEGER NOT NULL,
  linked_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  UNIQUE(student_id,guardian_id)
);
CREATE INDEX IF NOT EXISTS student_guardians_guardian_idx ON student_guardians(guardian_id,student_id);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  ticket_no TEXT NOT NULL UNIQUE,
  tracking_hash TEXT NOT NULL,
  requester_id TEXT REFERENCES users(id),
  requester_name TEXT NOT NULL,
  requester_email TEXT,
  requester_phone TEXT,
  category TEXT NOT NULL CHECK(category IN ('admissions','student_portal','exam','academic','technical','other')),
  subject TEXT NOT NULL CHECK(length(subject) BETWEEN 4 AND 180),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','waiting_user','resolved','closed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  assigned_to TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS support_tickets_status_idx ON support_tickets(status,priority,updated_at DESC);
CREATE TABLE IF NOT EXISTS support_ticket_messages (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  author_id TEXT REFERENCES users(id),
  author_name TEXT NOT NULL,
  is_staff INTEGER NOT NULL DEFAULT 0 CHECK(is_staff IN (0,1)),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 5000),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS support_ticket_messages_idx ON support_ticket_messages(ticket_id,created_at);

CREATE TABLE IF NOT EXISTS public_rate_limits (
  bucket_key TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(bucket_key,window_start)
);
