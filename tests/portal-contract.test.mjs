import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync("public/portal.html", "utf8");
const js = readFileSync("public/portal.js", "utf8");
const worker = readFileSync("worker/index.js", "utf8");
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
const referenced = new Set([...js.matchAll(/\$\("([^"]+)"\)/g)].map(m => m[1]));
const missing = [...referenced].filter(id => !ids.has(id));
assert.deepEqual(missing, [], "Every statically referenced portal element must exist in portal.html");

for (const route of [
  "/api/operations/access",
  "/api/proctor/exams",
  "/api/proctor/incidents",
  "/api/admin/venues",
  "/api/admin/appeals",
  "/api/exam-registrations"
]) assert.ok(worker.includes(route), `Missing API route: ${route}`);

assert.match(worker, /async scheduled\(controller,env,ctx\)/, "Scheduled exam expiry handler must exist");
assert.match(worker, /UPDATE attempts SET answers_json=.*status='in_progress'/, "Attempt finalization must be conditional");

assert.match(worker, /registration_required\) VALUES/, "Exam creation must persist the registration requirement");
assert.match(worker, /sessionEnd\|\|e\.closes_at/, "Attempt expiry must not exceed the assigned session end");
assert.match(worker, /exam_auto_submit_held_for_answer_integrity/, "Malformed saved answers must be held for review, not silently scored");
assert.match(worker, /Independent assessment reviewer access required/, "Appeal decisions must be separated from exam authors");
assert.match(worker, /scoped_student\.grade=\? AND scoped_student\.section=\?/, "Section-scoped incident review must verify grade and section");
assert.match(worker, /WHERE id=\? AND status='in_progress' AND expires_at<=\?/, "Scheduled expiry must atomically finalize only live expired attempts");
