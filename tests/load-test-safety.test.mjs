import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const script = "scripts/load-test.mjs";
const baseEnv = {
  ...process.env,
  K23_LOAD_PREFIX: "k23-load-",
  K23_LOAD_PASSWORD: "test-only-placeholder",
  K23_LOAD_USERS: "300",
  K23_LOAD_CONCURRENCY: "10"
};

function runWith(url, overrides = {}) {
  return spawnSync(process.execPath, [script], {
    encoding: "utf8",
    env: { ...baseEnv, K23_LOAD_URL: url, ...overrides },
    timeout: 5000
  });
}

test("load test refuses the production Worker hostname before making requests", () => {
  const result = runWith("https://kefitegna23-preparatory-school.cher8296.workers.dev");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /clearly named staging hostname; production targets are blocked/);
});

test("load test refuses non-HTTPS staging endpoints", () => {
  const result = runWith("http://k23-tsm-staging.example.workers.dev");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /clearly named staging hostname; production targets are blocked/);
});

test("load test rejects unsupported cohort sizes before contacting the host", () => {
  const result = runWith("https://k23-tsm-staging.example.workers.dev", {
    K23_LOAD_USERS: "200"
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /K23_LOAD_USERS must be 100, 300, 550 or 1000/);
});

test("load test configuration supports 100, 300, 550 and 1000 student cohorts", () => {
  const source = readFileSync(script, "utf8");
  assert.match(source, /\[100, 300, 550, 1000\]/);
  assert.match(source, /100, 300, 550 or 1000/);
});
