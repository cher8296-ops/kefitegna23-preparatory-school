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
