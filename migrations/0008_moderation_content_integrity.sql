-- Bind each independent moderation decision to the exact draft content reviewed.
ALTER TABLE exam_moderation ADD COLUMN content_checksum TEXT;
CREATE INDEX IF NOT EXISTS exam_moderation_content_idx ON exam_moderation(exam_id,content_checksum,reviewed_at DESC);
