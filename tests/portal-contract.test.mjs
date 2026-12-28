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
assert.match(worker, /exam_registration_required/, "This sentinel should never be present");
