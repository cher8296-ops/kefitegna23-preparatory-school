import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const worker = readFileSync("worker/index.js", "utf8");
const portal = readFileSync("public/portal.js", "utf8");
const html = readFileSync("public/portal.html", "utf8");
const migration = readFileSync("migrations/0012_timetable_and_school_attendance.sql", "utf8");

for (const table of ["timetable_events", "school_attendance"]) {
  assert.match(migration, new RegExp("CREATE TABLE IF NOT EXISTS " + table));
  assert.ok(worker.includes(table), "Worker must use " + table);
}
for (const token of [
  "UNIQUE(student_id,attendance_date)",
  "CHECK(status IN ('present','absent','late','excused'))",
  "weekday INTEGER NOT NULL CHECK(weekday BETWEEN 1 AND 7)",
  "teacher_id TEXT REFERENCES users(id)"
]) assert.ok(migration.includes(token), "School operations migration missing " + token);

for (const route of [
  "/api/timetable/me",
  "/api/admin/timetable",
  "/api/admin/attendance",
  "/api/admin/attendance.csv",
  "/api/admin/users",
  "/api/admin/users/import",
  "/api/admin/users.csv"
]) assert.ok(worker.includes(route), "Missing school management route " + route);

assert.match(worker, /School administrator access required/);
assert.match(worker, /Teachers may mark attendance only for their assigned class timetable/);
assert.match(worker, /Teacher roster scope mismatch/);
assert.match(worker, /Timetable conflict: teacher, class\/section or room is already scheduled/);
assert.match(worker, /Import 1–25 rows per batch/);
assert.match(portal, /No later batches were attempted/);
assert.match(worker, /password_hash/);
assert.match(worker, /DELETE FROM sessions WHERE user_id=\?/);
assert.match(worker, /attendance_date/);
assert.match(worker, /COALESCE\(bp\.pass_mark_percent,50\)/);
assert.match(worker, /outcome:x\.score===null\?null:/);
assert.match(worker, /outcome:r\.released_score===null\?null:/);
assert.match(worker, /teacher_feedback:x\.score===null\?null:x\.teacher_feedback/);
assert.match(worker, /Feedback is available after results are released/);
assert.match(worker, /Appeals open after the school releases results/);

for (const id of [
  "accountsManagementPanel", "timetableAdminPanel", "attendanceAdminPanel",
  "studentTimetablePanel", "accountsCsv", "attendanceRoster", "attendanceReport"
]) assert.ok(html.includes('id="' + id + '"'), "Portal must include " + id);
for (const token of [
  "parseCsvRows", "loadAccounts", "loadTimetable", "loadMyTimetable",
  "loadAttendanceReport", "data-edittimetable",
  "data-toggleaccount", "data-appeal"
]) assert.ok(portal.includes(token), "Portal must implement " + token);

assert.ok(html.includes("Print / Save PDF"), "Portal must provide print-to-PDF controls");
assert.match(portal, /studentTimetablePanel/);
assert.match(portal, /isSchoolAdmin\(\)\|\|isTeacher\(\)/);
assert.match(portal, /await loadMyTimetable\(\)/);
assert.match(portal, /esc\(r\.percentage/);

assert.match(worker, /return json\(\{summary,records:rows\.results,by_student:byStudent\}\)/, "Attendance reports must return summary, records and per-student percentages");
assert.match(worker, /\^\[\\s\]\*\[=\+\\-@\]/, "CSV exports must neutralize formula-leading cells");
assert.match(portal, /Attendance by student/, "Attendance report must show per-student summaries");
assert.match(portal, /printSchoolReport\("attendance"\)/, "Attendance PDF print must target only the attendance report");
assert.match(portal, /printSchoolReport\("timetable"\)/, "Timetable PDF print must target only the timetable report");
