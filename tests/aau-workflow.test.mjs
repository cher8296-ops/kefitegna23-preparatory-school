import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const worker = readFileSync("worker/index.js", "utf8");
const portal = readFileSync("public/portal.js", "utf8");
const html = readFileSync("public/portal.html", "utf8");
const loadTest = readFileSync("scripts/load-test.mjs", "utf8");

// Public AAU DLA workflow benchmark: candidate identity, assigned assessment,
// clear instructions, timed navigation, saved answers and controlled results.
assert.match(worker, /SELECT id,username,full_name,email,role,grade,section FROM users/);
assert.match(portal, /confirmCandidate/);
assert.match(portal, /confirmExamTitle/);
assert.match(portal, /examConfirmDialog/);
assert.match(worker, /exam_acknowledgements/);
assert.match(worker, /Review and acknowledge the current examination instructions before starting/);
assert.match(worker, /identity_check_required/);
assert.match(worker, /registration_required/);
assert.match(worker, /exam_registrations/);
assert.match(worker, /sessionEnd\|\|e\.closes_at/);
assert.match(portal, /countdown\(current\.expires_at\)/);
assert.match(portal, /startAutosave\(\)/);
assert.match(portal, /All answers saved/);
assert.match(portal, /data-q-index/);
assert.match(html, /aria-label="Question navigation"/);
assert.match(worker, /exam_auto_submitted/);
assert.match(worker, /results_release_mode/);

// Publicly described testing-centre operations: venue/session planning,
// candidate roster, identity check-in, incidents and scoped staff roles.
for (const route of [
  "/api/admin/venues",
  "/api/admin/exams/",
  "/api/proctor/exams",
  "/api/proctor/incidents",
  "/api/operations/access"
]) assert.ok(worker.includes(route), `Missing exam-centre workflow: ${route}`);
assert.match(worker, /candidates/);
assert.match(worker, /check-in/);
assert.match(worker, /identity_checked/);
assert.match(worker, /role_assignments/);
assert.match(worker, /exam_incident_history/);

// School-specific SIS workflows: student accounts, attendance, results,
// appeals and exports remain separate from AAU's private iSIMS.
for (const route of [
  "/api/admin/users",
  "/api/admin/attendance",
  "/api/results",
  "/api/admin/appeals",
  "/api/transcript"
]) assert.ok(worker.includes(route), `Missing school information workflow: ${route}`);

// Load testing must never target production and supports the requested cohort sizes.
assert.match(loadTest, /\[100, 300, 550, 1000\]/);
assert.match(loadTest, /clearly named staging hostname/);
assert.match(loadTest, /production targets are blocked/);

 // AAU-described exam-day controls: scoped technology monitor, background declaration and single-use OTP.
assert.match(worker, /technology_monitor/);
assert.match(worker, /exam_session_controls/);
assert.match(worker, /session_unlock_required/);
assert.match(worker, /exam_background_responses/);
assert.match(worker, /exam_access_codes/);
assert.match(worker, /\[A-F0-9\]\{16\}/);
assert.match(portal, /opsUnlockSession/);
assert.match(portal, /opsAccessCodeStatus/);
assert.match(portal, /examBackgroundFields/);
assert.match(portal, /examAccessCode/);
assert.equal((html.match(/name="session_unlock_required"/g)||[]).length,1);
assert.equal((html.match(/name="background_information_required"/g)||[]).length,1);
assert.match(portal, /opsAccessCodeStatus/);

// Exam-centre readiness evidence: eight checks are required before a protected session unlock.
assert.ok(worker.includes("site-readiness"), "Worker must expose scoped exam site readiness route");
assert.match(worker, /exam_site_readiness/);
assert.match(worker, /candidate_roster.*identity_process.*devices_power.*network_connectivity.*accessibility_support.*invigilation_staff.*emergency_contact.*trial_run/);
assert.match(worker, /Complete and save all eight exam-site readiness checks before unlocking this examination/);
assert.match(portal, /siteReadinessLoad/);
assert.match(portal, /siteReadinessSave/);
assert.match(html, /data-readiness="trial_run"/);
assert.match(html, /id="siteReadinessPanel"/);
assert.match(portal, /loadSiteReadiness/);
assert.match(portal, /saveSiteReadiness/);
