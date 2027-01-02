-- Bounded, no-card document storage in the existing D1 database.
-- Existing R2 records retain storage_backend='r2'; new records explicitly use D1.
PRAGMA foreign_keys = ON;
ALTER TABLE resource_library ADD COLUMN storage_backend TEXT NOT NULL DEFAULT 'r2' CHECK(storage_backend IN ('r2','d1'));
ALTER TABLE admission_documents ADD COLUMN storage_backend TEXT NOT NULL DEFAULT 'r2' CHECK(storage_backend IN ('r2','d1'));
CREATE TABLE IF NOT EXISTS file_storage_objects (
 file_id TEXT PRIMARY KEY,
 file_size INTEGER NOT NULL CHECK(file_size BETWEEN 1 AND 2097152),
 created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS file_storage_chunks (
 file_id TEXT NOT NULL REFERENCES file_storage_objects(file_id) ON DELETE CASCADE,
 chunk_index INTEGER NOT NULL CHECK(chunk_index >= 0),
 chunk_data BLOB NOT NULL CHECK(length(chunk_data) BETWEEN 1 AND 49152),
 PRIMARY KEY(file_id,chunk_index)
);
CREATE INDEX IF NOT EXISTS file_storage_chunks_file_idx ON file_storage_chunks(file_id,chunk_index);
