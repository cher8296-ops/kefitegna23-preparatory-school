import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync("public/portal.html", "utf8");
const js = readFileSync("public/portal.js", "utf8");
const worker = readFileSync("worker/index.js", "utf8");
const idList = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const duplicateIds = [...new Set(idList.filter((id, index) => idList.indexOf(id) !== index))];
assert.deepEqual(duplicateIds, [], "Portal HTML must not contain duplicate element IDs");
const ids = new Set(idList);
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

assert.match(worker, /registration_required,randomize_questions,identity_check_required,results_release_mode/, "Exam creation must persist registration and assessment policies");
assert.match(worker, /sessionEnd\|\|e\.closes_at/, "Attempt expiry must not exceed the assigned session end");
assert.match(worker, /exam_auto_submit_held_for_answer_integrity/, "Malformed saved answers must be held for review, not silently scored");
assert.match(worker, /Independent assessment reviewer access required/, "Appeal decisions must be separated from exam authors");
assert.match(worker, /scoped_student\.grade=\? AND scoped_student\.section=\?/, "Section-scoped incident review must verify grade and section");
assert.match(worker, /WHERE id=\? AND status='in_progress' AND expires_at<=\?/, "Scheduled expiry must atomically finalize only live expired attempts");

for (const route of [
  "/api/admin/blueprints",
  "/api/admin/exams/:id/blueprint",
  "/api/admin/exams/:id/accommodations",
  "/api/admin/exams/:id/item-analysis",
  "/api/admin/exams/:id/archive",
  "/api/admin/appeal-history"
]) assert.ok(worker.includes(route.split(":id")[0]), `Missing assessment workflow route: ${route}`);

assert.match(worker, /secureShuffle/, "Question randomization must use a cryptographically secure shuffle");
assert.match(worker, /question_order_json/, "Randomized question order must persist across resume");
assert.match(worker, /extra_time_minutes/, "Candidate accommodations must be applied");
assert.match(worker, /identity_check_required/, "Exams requiring identity checks must enforce proctor verification");
assert.match(worker, /results_release_mode/, "Result release policy must be enforced");
assert.match(worker, /exam_item_analysis/, "Item analysis must be persisted");
assert.match(worker, /exam_archives/, "Exam archive snapshots must be persisted");
assert.match(worker, /exam_appeal_history/, "Appeal decision history must be recorded");
assert.match(worker, /const feedbackAttempt=/, "Candidate feedback endpoint must be attempt-scoped");
assert.match(worker, /Feedback is available after grading/, "Candidate feedback must only open after grading");
assert.match(worker, /Feedback has already been submitted for this attempt/, "Candidate feedback must be one submission per attempt");

assert.match(worker, /Examination has not opened yet/, "API must reject starting an exam before opening time");
assert.match(worker, /Examination closing time has passed/, "API must reject starting an exam after closing time");
assert.match(js, /now<exam\.opens_at/, "Student portal must prevent premature exam start");
assert.match(js, /now>=exam\.closes_at/, "Student portal must prevent late exam start");
assert.match(js, /questionNav/, "Student portal must provide question navigation");
assert.match(js, /All answers saved/, "Student portal must report autosave success");
assert.match(js, /beforeunload/, "Student portal must warn before leaving an active attempt");
assert.ok(html.includes('id="examConfirmDialog"'), "Candidate must receive a dedicated examination confirmation dialog");
assert.match(html, /aria-labelledby="examConfirmTitle"/, "Exam confirmation dialog must have an accessible name");
assert.match(html, /aria-describedby="examConfirmHelp"/, "Exam confirmation dialog must have accessible instructions");
for (const id of ["confirmCandidate","confirmStudentId","confirmGradeSection","confirmExamTitle","confirmSubject","confirmDuration","confirmWindow","confirmInstructions","confirmError"]) {
 assert.ok(ids.has(id), "Exam confirmation dialog must show "+id);
}
assert.match(js, /dialog\.showModal\(\)/, "Exam confirmation must use the native accessible modal dialog");
assert.match(js, /examConfirmStart.*focus/, "Keyboard focus must move to the explicit exam-start action");
assert.doesNotMatch(js.slice(js.indexOf("async function start(id)"),js.indexOf("async function submit(auto)")), /confirm\(/, "Starting an exam must not rely on a browser confirm dialog");
assert.match(js, /async function parseXlsxRows\(file\)/, "Account management must parse native XLSX workbooks");
assert.match(js, /DecompressionStream\("deflate-raw"\)/, "XLSX ZIP decompression must use the browser compression API");
assert.match(html, /\.xlsx,application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet/, "Account import file picker must accept native XLSX");
assert.match(js, /file\.size>10\*1024\*1024/, "XLSX import must enforce a bounded file size");
assert.match(js, /count>2000/, "XLSX import must bound archive entry counts");
assert.match(js, /entry\.uncompressed>20\*1024\*1024/, "XLSX import must bound decompressed entry sizes");
assert.match(js, /row\.slice\(headers\.length\)/, "XLSX import must reject non-empty unexpected columns");



assert.match(worker, /const acknowledgeExam=u\.pathname\.match/, "Student must have a dedicated exam-instruction acknowledgement route");
assert.match(worker, /exam_instructions_acknowledged/, "Instruction acknowledgement must be written to the audit log");
assert.match(worker, /exam_version,content_checksum,acknowledged_at/, "Acknowledgement must record the published version and checksum");
assert.match(worker, /Review and acknowledge the current examination instructions before starting/, "Exam start must reject missing or stale instruction acknowledgement");
assert.match(js, /\/acknowledge/, "Portal must acknowledge exam instructions before starting");
