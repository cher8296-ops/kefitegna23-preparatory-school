-- K23 certificate request notes; the canonical certificate lifecycle is migration 0017.
ALTER TABLE certificate_requests ADD COLUMN student_note TEXT NOT NULL DEFAULT '' CHECK(length(student_note)<=1000);
