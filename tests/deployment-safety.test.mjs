import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const staging = readFileSync(".github/workflows/deploy-cloudflare-staging.yml", "utf8");
const production = readFileSync(".github/workflows/deploy-cloudflare.yml", "utf8");
const load = readFileSync(".github/workflows/load-test-staging.yml", "utf8");
const backup = readFileSync(".github/workflows/backup-cloudflare.yml", "utf8");
const restore = readFileSync(".github/workflows/restore-cloudflare.yml", "utf8");

assert.match(staging, /workflow_dispatch:/, "Staging deployment must be explicitly manual");
assert.match(staging, /database_name = "k23-tsm-staging"/, "Staging must use a separately named D1 database");
assert.match(staging, /name = "kefitegna23-preparatory-school-staging"/, "Staging must use a separate Worker name");
assert.match(staging, /test "\$database_id" != "62ebea71-3ef5-4739-a02e-03636e9a05da"/, "Staging must reject the production D1 database ID");
assert.match(staging, /wrangler\.staging\.toml/, "Staging must deploy with its generated isolated config");
assert.match(staging, /api\/health/, "Staging deployment must check the live health endpoint");
assert.match(staging, /Production resources were not targeted/, "Staging failure output must make the production boundary explicit");

assert.match(production, /workflow_dispatch:/, "Production deployment must require a manual dispatch");
assert.doesNotMatch(production, /push:\s*\n\s*branches:/, "Production must not deploy automatically on push");
assert.match(production, /database_id = "62ebea71-3ef5-4739-a02e-03636e9a05da"/, "Production workflow must validate the configured production D1 database ID");
assert.match(production, /d1 migrations apply kefitegna23-tms --remote --config wrangler\.toml/, "Production workflow must migrate only the named production database");

assert.match(load, /K23_STAGING_URL/, "Load tests must use the dedicated staging URL secret");
assert.match(load, /K23_STAGING_STUDENT_PASSWORD/, "Load tests must use a staging-only student password");
assert.match(load, /"300", "550", "1000"/, "Load test cohorts must be explicit and bounded");
assert.match(load, /K23_LOAD_CONCURRENCY: "50"/, "Load-test concurrency must remain bounded");

assert.match(backup, /workflow_dispatch:/, "Database export must be explicitly manual");
assert.match(backup, /retention-days: 30/, "Database backup artifact retention must be bounded");
assert.match(restore, /workflow_dispatch:/, "Point-in-time restore must be explicitly manual");
assert.match(restore, /test "\$CONFIRMATION" = "RESTORE"/, "Destructive restore must require exact confirmation");
assert.match(restore, /--force/, "Restore command is destructive and must remain documented as such");

const wrangler = readFileSync("wrangler.toml", "utf8");
const fileStorageMigration = readFileSync("migrations/0016_no_card_d1_file_storage.sql", "utf8");
const worker = readFileSync("worker/index.js", "utf8");
assert.doesNotMatch(wrangler, /\[\[r2_buckets\]\]/, "No-card deployment must not require an R2 bucket binding");
assert.match(fileStorageMigration, /CREATE TABLE IF NOT EXISTS file_storage_objects/);
assert.match(fileStorageMigration, /CREATE TABLE IF NOT EXISTS file_storage_chunks/);
assert.match(worker, /async function reserveK23File/);
assert.match(worker, /await env\.DB\.batch\(statements\)/, "Chunk writes must be batched atomically");
assert.match(worker, /await reserveK23File\(env,id,checked\.bytes\.length,now\)/, "Admission and resource uploads must reserve quota");
assert.match(worker, /K23_FILE_STORAGE_LIMIT=400\*1024\*1024/);
assert.doesNotMatch(worker, /k23StorageCapacity/, "Legacy non-atomic capacity checks must be removed");
assert.doesNotMatch(staging, /r2\/buckets/, "Staging provisioning must not require R2 API permissions");

const publicCss = readFileSync("public/styles.css", "utf8");
const portalCss = readFileSync("public/portal.css", "utf8");
assert.match(publicCss, /#admissions\.notice\{display:grid/);
assert.match(publicCss, /#admissions \.public-service-form label/);
assert.match(publicCss, /#admissions #admissionStatusForm \.button-outline/);
assert.match(portalCss, /\.exam-login-card\{height:auto;min-height:0;overflow:visible\}/);
assert.match(portalCss, /@media\(max-height:700px\)/);
