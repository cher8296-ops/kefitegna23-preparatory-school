import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const blueprint = readFileSync("docs/AAU_MODERN_TECHNOLOGY_BLUEPRINT.md", "utf8");

for (const heading of [
  "## 2. Evidence boundary and AAU benchmark",
  "## 3. Academic assessment governance",
  "## 4. Assessment interoperability standards",
  "## 5. Modern assessment science",
  "## 6. AI governance",
  "## 7. Cloudflare-first reference architecture",
  "## 8. Security and privacy baseline",
  "## 9. Accessibility and low-bandwidth design",
  "## 10. Data integrity and integration",
  "## 11. Reliability, observability and disaster recovery",
  "## 12. Release gates",
  "## 13. Implementation sequence",
  "## 14. Verification record"
]) {
  assert.ok(blueprint.includes(heading), `Blueprint is missing section: ${heading}`);
}

for (const standard of ["QTI 3.0", "OneRoster 1.2", "LTI 1.3", "Open Badges 3.0", "OWASP API Security", "WCAG 2.2"]) {
  assert.ok(blueprint.includes(standard), `Blueprint is missing standard: ${standard}`);
}

for (const safeguard of [
  "Human approval",
  "idempotency keys",
  "guardian",
  "answer key",
  "isolated staging",
  "restore to a separate isolated database",
  "Do not claim AAU/iSIMS integration"
]) {
  assert.ok(blueprint.toLowerCase().includes(safeguard.toLowerCase()), `Blueprint is missing safeguard: ${safeguard}`);
}

assert.match(blueprint, /does not itself implement QTI, OneRoster, LTI, Open Badges/);
assert.match(blueprint, /Do not activate paid features or incur charges without the owner's approval/);
