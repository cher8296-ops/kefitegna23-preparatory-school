import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const worker = readFileSync("worker/index.js", "utf8");
const migration = readFileSync("migrations/0006_assessment_quality_and_accessibility.sql", "utf8");
const integrityMigration = readFileSync("migrations/0008_moderation_content_integrity.sql", "utf8");

for (const token of [
  "exam_blueprints", "exam_blueprint_sections", "exam_accommodations",
  "exam_feedback", "exam_archives", "exam_item_analysis",
  "exam_appeal_history", "exam_incident_history"
]) assert.ok(migration.includes(token), `Migration must create ${token}`);

for (const token of [
  "secureShuffle", "question_order_json", "extra_time_minutes",
  "identity_check_required", "results_release_mode", "exam_item_analysis",
  "exam_archives", "exam_appeal_history", "exam_feedback"
]) assert.ok(worker.includes(token), `Worker must implement ${token}`);

assert.match(worker, /documented approval reason are required/);
assert.match(worker, /identity must be checked by an assigned proctor/);
assert.match(worker, /Feedback has already been submitted for this attempt/);
assert.match(worker, /Blueprint subject and grade must match the examination/);
assert.match(worker, /discrimination_index/);
assert.match(worker, /checksum/);

assert.match(worker, /Independent assessment moderator access required/);
assert.match(worker, /The examination author cannot moderate their own examination/);
assert.match(worker, /Independent approval for the current, unchanged examination content is required before publication/);
assert.match(worker, /Blueprint mismatch for topic/);
assert.match(worker, /results_release_mode/);
assert.match(worker, /question_order_json/);

assert.match(integrityMigration, /content_checksum TEXT/);
assert.match(worker, /assessmentContentChecksum/);
assert.match(worker, /Independent approval for the current, unchanged examination content/);

// Appeal decisions must be made by an independent reviewer, never by the exam author.
assert.match(worker, /An examination author cannot review an appeal for their own examination/);
assert.match(worker, /hasAssignedRole\(env,user,"test_admin","exam",ap\.exam_id\)/);
assert.match(worker, /scope_type='exam' AND active=1/);
