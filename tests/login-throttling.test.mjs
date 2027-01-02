import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const worker = readFileSync("worker/index.js", "utf8");
const loginStart = worker.indexOf('if(u.pathname==="/api/auth/login"');
const loginEnd = worker.indexOf('if(u.pathname==="/api/auth/logout"', loginStart);
assert.ok(loginStart >= 0 && loginEnd > loginStart, "Login handler must exist");
const login = worker.slice(loginStart, loginEnd);

assert.match(login, /account-ip:/, "Account throttle must be scoped to account and source IP");
assert.match(login, /login-ip:/, "A separate IP-wide bucket must slow password spraying");
assert.match(login, /recordFailure\(accountIpKey,5\)/, "Five failures must throttle one account/IP pair");
assert.match(login, /recordFailure\(ipKey,30\)/, "Thirty failures must throttle the source IP");
assert.match(login, /CF-Connecting-IP/, "Source IP must come from Cloudflare edge request metadata");
assert.match(login, /Retry-After/, "Throttled responses must include Retry-After");
assert.doesNotMatch(login, /digest\(String\(b\.username\)\.trim\(\)\.toLowerCase\(\)\)/, "Do not globally lock an account using username alone");
assert.match(login, /DELETE FROM login_attempts WHERE login_key=\?/,
  "Successful login must clear the account/IP failure bucket");

const developerStart = worker.indexOf("async function canDevelopQuestions");
const developerEnd = worker.indexOf("async function canManageUsers", developerStart);
assert.ok(developerStart >= 0 && developerEnd > developerStart, "Scoped test developer permission helper must exist");
const developer = worker.slice(developerStart, developerEnd);
assert.match(developer, /test_developer/, "Question authoring must recognize the AAU-inspired test developer role");
assert.match(developer, /"school"/, "School-scoped question developer assignment must be supported");
assert.match(developer, /"grade"/, "Grade-scoped question developer assignment must be supported");
assert.match(developer, /"section"/, "Section-scoped question developer assignment must be supported");
const bankStart = worker.indexOf('if(u.pathname==="/api/admin/question-bank"');
const bankEnd = worker.indexOf("const bankReview=", bankStart);
assert.ok(bankStart >= 0 && bankEnd > bankStart, "Question bank route must exist");
const bank = worker.slice(bankStart, bankEnd);
assert.match(bank, /developsQuestions&&!managesExams/, "Scoped question developers must only see their own drafts");
assert.match(bank, /if\(!managesExams&&!developsQuestions\)/, "Question bank must deny unassigned roles");
