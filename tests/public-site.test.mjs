import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync("public/index.html", "utf8");
const app = readFileSync("public/app.js", "utf8");

const requiredSections = [
  "home", "about", "academics", "research-library", "admissions",
  "calendar", "student-services", "news", "contact"
];

for (const id of requiredSections) {
  assert.match(html, new RegExp('id="' + id + '"'), `Missing public website section: ${id}`);
}

const nav = html.match(/<nav id="mainNav"[\s\S]*?<\/nav>/)?.[0] || "";
for (const id of ["home", "about", "academics", "research-library", "admissions", "calendar", "student-services", "news", "contact"]) {
  assert.ok(nav.includes('href="#' + id + '"'), `Missing navigation link to #${id}`);
}

assert.match(html, /href="\/portal"/, "Public site must link to the secure student/staff portal");
assert.match(html, /data-en="Research & library"[\s\S]*?data-om=/, "Research/library content must be trilingual");
assert.match(html, /data-en="Admissions"[\s\S]*?data-om=[\s\S]*?data-am=/, "Admissions navigation must be trilingual");
assert.match(html, /Academic calendar & important dates/, "Academic calendar section must be present");
assert.match(html, /only dates approved by school administration/, "Calendar must not invent unapproved dates");
assert.match(html, /Browse approved public learning materials below/, "Library details must remain grounded in approved public resources");
assert.match(app, /data-en\]\[data-om\]\[data-am/, "Language switcher must handle all three languages");
assert.match(app, /document\.documentElement\.lang=language/, "Language switcher must update document language");
assert.match(app, /Promise\.allSettled\(targets\.map/, "Public content sections must fail independently");
assert.match(app, /public\/resources\/.*\/file/, "Public learning resources must expose secure download links");
assert.match(app, /Africa\/Addis_Ababa/, "Published event times must use the school timezone");

assert.match(html, /data-label-en="Open navigation"[\s\S]*?data-label-om=[\s\S]*?data-label-am=/, "Mobile navigation accessible label must be trilingual");
assert.match(html, /<strong><span data-en="Every learner\."/ , "Translated hero motto must preserve its nested line break markup");
assert.match(app, /data-label-en\]\[data-label-om\]\[data-label-am/, "Language switcher must update accessible labels");

const worker = readFileSync("worker/index.js", "utf8");
const portal = readFileSync("public/portal.html", "utf8");
const guardian = readFileSync("public/guardian.html", "utf8");
const migration = readFileSync("migrations/0014_public_admissions_cms_guardians_helpdesk.sql", "utf8");
for (const route of [
  "/api/admissions/apply", "/api/admissions/status", "/api/admin/admissions",
  "/api/public/announcements", "/api/public/events", "/api/public/resources",
  "/api/admin/announcements", "/api/admin/events", "/api/admin/guardians",
  "/api/guardian/login", "/api/guardian/wards", "/api/helpdesk/tickets",
  "/api/helpdesk/track", "/api/admin/helpdesk/tickets"
]) assert.ok(worker.includes(route), "Missing public/family workflow route: " + route);
for (const table of [
  "admission_applications", "public_announcements", "school_events",
  "resource_library", "guardian_accounts", "guardian_sessions",
  "student_guardians", "support_tickets", "support_ticket_messages",
  "public_rate_limits"
]) assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS " + table), "Missing table: " + table);
assert.match(worker, /access_code_hash/);
assert.match(worker, /tracking_hash/);
assert.match(worker, /RETURNING request_count/);
assert.match(worker, /guardian_sessions/);
assert.match(worker, /results_release_mode/);
assert.match(html, /publicAdmissionForm/);
assert.match(html, /publicHelpdeskForm/);
assert.match(html, /publicTicketTrackForm/);
assert.match(html, /publicAnnouncements/);
assert.match(html, /publicEvents/);
assert.match(html, /publicResources/);
assert.match(html, /href="\/guardian"/);
assert.match(guardian, /api\("\/wards"/);
assert.match(guardian, /attendance/);
assert.match(guardian, /results/);
assert.match(portal, /schoolServicesAdmin/);
assert.match(portal, /guardianCreateForm/);

const faqStart = html.indexOf('<section class="section" id="faq"');
const faqEnd = html.indexOf("</section>", faqStart);
const faq = faqStart >= 0 && faqEnd >= 0 ? html.slice(faqStart, faqEnd + "</section>".length) : "";
assert.ok(faq, "Public website must include a dedicated help and FAQ section");
assert.ok(nav.includes('href="#faq"'), "Main navigation must link to Help and FAQ");
assert.ok(faq.includes("<details>") && faq.includes("<summary"), "FAQ answers must use native accessible disclosure controls");
for (const phrase of ["How do I apply for admission?","How can I check my admission status?","What if I cannot sign in?","How do parents and guardians view student information?"]) assert.ok(faq.includes(phrase), "Missing public help topic: "+phrase);
for (const language of ["data-en=","data-om=","data-am="]) assert.ok(faq.split(language).length - 1 >= 8, "FAQ must be trilingual");

const styles = readFileSync("public/styles.css", "utf8");
assert.ok(styles.includes(".section .eyebrow{color:#805b13}"), "Section eyebrow text must meet WCAG AA contrast on light backgrounds");

const portalStyles = readFileSync("public/portal.css", "utf8");
const guardianStyles = readFileSync("public/guardian.css", "utf8");
for (const [name, css] of [["public site", styles], ["staff/student portal", portalStyles], ["guardian portal", guardianStyles]]) {
  assert.ok(css.includes("--navy:#015484"), name + " must use the AAU institutional blue");
  assert.ok(css.includes("--blue:#0b3f75") || css.includes("--navy2:#0b3f75"), name + " must use the AAU deep-blue support colour");
  assert.ok(css.includes("--gold:#e3cca3"), name + " must use the restrained AAU gold accent");
  assert.ok(css.includes("--aau-red:#ef4c54") || css.includes("border-bottom:3px solid var(--aau-red)"), name + " must retain the AAU red accent");
}
assert.match(portalStyles, /@media\(max-width:760px\)/, "Portal must retain mobile navigation and table layouts");
assert.match(guardianStyles, /@media\(max-width:640px\)/, "Guardian portal must retain mobile layouts");
