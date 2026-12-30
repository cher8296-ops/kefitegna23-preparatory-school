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
assert.match(html, /No examination date, holiday or deadline is published until approved/, "Calendar must not invent unapproved dates");
assert.match(html, /Library hours, borrowing guidance/, "Library details must be published only when confirmed");
assert.match(app, /data-en\]\[data-om\]\[data-am/, "Language switcher must handle all three languages");
assert.match(app, /document\.documentElement\.lang=language/, "Language switcher must update document language");

assert.match(html, /data-label-en="Open navigation"[\s\S]*?data-label-om=[\s\S]*?data-label-am=/, "Mobile navigation accessible label must be trilingual");
assert.match(html, /<strong><span data-en="Every learner\."/ , "Translated hero motto must preserve its nested line break markup");
assert.match(app, /data-label-en\]\[data-label-om\]\[data-label-am/, "Language switcher must update accessible labels");
