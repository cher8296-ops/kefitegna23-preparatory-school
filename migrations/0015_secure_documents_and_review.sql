-- Secure document records and explicit review state for the existing K23 resource library.
PRAGMA foreign_keys = ON;
ALTER TABLE resource_library ADD COLUMN review_status TEXT NOT NULL DEFAULT 'pending' CHECK(review_status IN ('pending','approved','rejected'));
CREATE INDEX IF NOT EXISTS resource_review_idx ON resource_library(review_status,status,visibility);
CREATE TABLE IF NOT EXISTS admission_documents (
 id TEXT PRIMARY KEY,
 application_id TEXT NOT NULL REFERENCES admission_applications(id) ON DELETE CASCADE,
 document_type TEXT NOT NULL CHECK(document_type IN ('identity','transcript','other')),
 storage_key TEXT NOT NULL UNIQUE,
 original_filename TEXT NOT NULL,
 mime_type TEXT NOT NULL CHECK(mime_type IN ('application/pdf','image/jpeg','image/png','image/webp')),
 file_size INTEGER NOT NULL CHECK(file_size BETWEEN 1 AND 10485760),
 sha256 TEXT NOT NULL,
 review_status TEXT NOT NULL DEFAULT 'pending' CHECK(review_status IN ('pending','approved','rejected')),
 reviewed_by TEXT REFERENCES users(id),
 reviewed_at INTEGER,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admission_documents_app_idx ON admission_documents(application_id,created_at);
