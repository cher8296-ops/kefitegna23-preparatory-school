import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const worker = readFileSync("worker/index.js", "utf8");
const schema = readFileSync("migrations/0010_secure_question_bank.sql", "utf8");
const extendedSchema = readFileSync("migrations/0011_extended_question_types.sql", "utf8");

for (const route of [
  "/api/admin/question-bank",
]) assert.ok(worker.includes(route), `Missing question-bank route: ${route}`);

for (const field of [
  "created_by", "subject", "grade", "question_type", "correct_answer",
  "reviewed_by", "reviewed_at", "review_notes", "status"
]) assert.match(schema, new RegExp("\\b" + field + "\\b"), `Question-bank schema missing ${field}`);

assert.ok(worker.includes("const bankReview=u.pathname.match"), "Question-bank review route must exist");
assert.ok(worker.includes("const bankAttach=u.pathname.match"), "Question-bank exam-assembly route must exist");
assert.match(worker, /Authors cannot approve their own question-bank items/);
assert.match(worker, /Independent question-bank reviewer access required/);
assert.match(worker, /Only approved question-bank items can be added to an examination/);
assert.match(worker, /Question-bank subject and grade must match the examination/);
assert.match(worker, /question_bank_item_added_to_exam/);
assert.match(worker, /question_bank_item_created/);
assert.ok(worker.includes('"question_bank_item_"+status'), "Question-bank review must be audited");
assert.ok(worker.includes("new Set(b.options.map(x=>x.trim()))"), "MCQ options must be unique");
assert.ok(schema.includes("CHECK(status IN ('draft','approved','changes_required','retired'))"));
assert.ok(schema.includes("CHECK(question_type IN ('mcq','true_false','short_answer'))"), "Base migration preserves legacy question types");
assert.ok(extendedSchema.includes("CHECK(question_type IN ('mcq','true_false','short_answer','fill_blank','matching'))"), "Latest migration enables fill-in-blank and matching in the question bank");
assert.ok(extendedSchema.includes("response_config_json TEXT NOT NULL DEFAULT '{}'"), "Extended migration stores typed response configuration");
assert.match(worker,/question-bank items/);
assert.match(worker,/q\.options_json,q\.points,q\.status/,"Question-bank listing returns options but not answer configuration");
assert.match(worker,/Authorized gradebook access required/);
assert.ok(worker.includes("SELECT id,username,full_name,email,grade,section,active,created_at FROM users"), "Student directory returns the intended student record fields");
assert.match(worker,/teacher_feedback:r\.released_score===null\?null:r\.teacher_feedback/,"Transcript feedback must not leak before results are released");
assert.match(worker,/attachment/);
