import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const worker=readFileSync("worker/index.js","utf8");
const html=readFileSync("public/index.html","utf8");
const app=readFileSync("public/app.js","utf8");
const portal=readFileSync("public/portal.html","utf8");
const migration=readFileSync("migrations/0017_certificates_and_leadership.sql","utf8");

for(const route of [
 "/api/certificates/verify",
 "/api/certificates/requests",
 "/api/admin/certificates/requests",
 "/issue",
 "/revoke"
]) assert.ok(worker.includes(route), "Missing certificate workflow route: "+route);

for(const table of ["certificate_requests","issued_certificates"])
 assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS "+table),"Missing certificate table: "+table);
assert.match(migration,/UNIQUE/);
assert.match(worker,/Only registrar-approved requests can be issued/);
assert.match(worker,/certificateReview=u\.pathname\.match/);
assert.match(worker,/certificateIssue=u\.pathname\.match/);
assert.match(worker,/certificateRevoke=u\.pathname\.match/);
assert.match(worker,/api\/certificates\/verify/);
assert.match(worker,/verification_code_hash/);
assert.match(worker,/student_note/);
assert.match(worker,/reviewer_note/);
assert.match(worker,/certificate_revoked/);
assert.match(html,/id="certificates"/);
assert.match(html,/certificateVerifyForm/);
assert.match(portal,/value="enrollment"/);
assert.match(portal,/value="academic_record"/);
assert.match(portal,/maxlength="500"/i);
assert.match(app,/certificateVerifyForm/);

// Public library is searchable and download links are generated only from approved public feed.
assert.match(html,/id="resourceSearch"/);
assert.match(app,/cachedPublicResources/);
assert.match(app,/renderPublicResources/);
assert.match(app,/api\/public\/resources/);
assert.match(worker,/review_status='approved' AND visibility='public'/);

// Leadership information is deliberately non-fictional until school publishes approved names.
assert.match(html,/id="leadership"/);
assert.match(html,/only after school approval/);

// All language switching retains nested HTML rather than replacing its children.
assert.match(app,/el\.children\.length===0/);
assert.match(html,/id="leadership"[\s\S]*data-en=[\s\S]*data-om=[\s\S]*data-am=/);
assert.match(html,/data-en="Verify certificate"[\s\S]*data-om=[\s\S]*data-am=/);
