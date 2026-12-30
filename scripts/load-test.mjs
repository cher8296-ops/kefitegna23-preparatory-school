import { performance } from "node:perf_hooks";

const base = String(process.env.K23_LOAD_URL || "").replace(/\/$/, "");
const prefix = String(process.env.K23_LOAD_PREFIX || "");
const password = String(process.env.K23_LOAD_PASSWORD || "");
const users = Number(process.env.K23_LOAD_USERS || 100);
if (!base || !prefix || !password) throw new Error("Set K23_LOAD_URL, K23_LOAD_PREFIX and K23_LOAD_PASSWORD.");
if (!Number.isInteger(users) || users < 1 || users > 500) throw new Error("K23_LOAD_USERS must be 1–500.");
const hostname = new URL(base).hostname;
if (!hostname.includes("staging")) throw new Error("Load tests are restricted to a staging hostname containing 'staging'. Never target production.");
const metrics = [];
let failures = 0;
const request = async (url, options, label) => {
  const start = performance.now();
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(30000) });
    const elapsed = performance.now() - start;
    metrics.push({ label, elapsed, status: response.status });
    if (!response.ok) failures++;
    return response;
  } catch (error) {
    metrics.push({ label, elapsed: performance.now() - start, status: 0 });
    failures++;
    return null;
  }
};
const health = await request(base + "/api/health", {}, "health");
if (!health?.ok) throw new Error("Staging health check failed; load test aborted.");
const start = performance.now();
await Promise.all(Array.from({ length: users }, async (_, index) => {
  const username = prefix + String(index + 1).padStart(4, "0");
  const login = await request(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Origin": base },
    body: JSON.stringify({ username, password })
  }, "login");
  if (!login?.ok) return;
  const cookie = login.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) { failures++; return; }
  for (const [path, label] of [
    ["/api/auth/me", "session"],
    ["/api/exams", "exams"],
    ["/api/results", "results"],
    ["/api/transcript", "transcript"]
  ]) await request(base + path, { headers: { Cookie: cookie } }, label);
}));
const duration = (performance.now() - start) / 1000;
const percentile = (values, p) => values.length ? values.slice().sort((a,b)=>a-b)[Math.min(values.length-1,Math.ceil(values.length*p)-1)] : 0;
const groups = {};
for (const m of metrics) (groups[m.label] ||= []).push(m);
for (const [label, values] of Object.entries(groups)) {
  const times = values.map(x=>x.elapsed);
  process.stdout.write(JSON.stringify({ label, requests: values.length, failures: values.filter(x=>x.status<200||x.status>=300).length, p50_ms: Math.round(percentile(times,.5)), p95_ms: Math.round(percentile(times,.95)), max_ms: Math.round(Math.max(...times)) }) + "\n");
}
process.stdout.write(JSON.stringify({ virtual_students: users, total_requests: metrics.length+1, failed_requests: failures, duration_seconds: Number(duration.toFixed(2)) }) + "\n");
if (failures) process.exitCode = 1;
