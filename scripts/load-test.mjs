import { performance } from "node:perf_hooks";

const base = String(process.env.K23_LOAD_URL || "").replace(/\/$/, "");
const prefix = String(process.env.K23_LOAD_PREFIX || "");
const password = String(process.env.K23_LOAD_PASSWORD || "");
const users = Number(process.env.K23_LOAD_USERS || 300);
const concurrency = Number(process.env.K23_LOAD_CONCURRENCY || 50);

if (!base || !prefix || !password) {
  throw new Error("Set K23_LOAD_URL, K23_LOAD_PREFIX and K23_LOAD_PASSWORD.");
}
if (!Number.isInteger(users) || ![300, 550, 1000].includes(users)) {
  throw new Error("K23_LOAD_USERS must be 300, 550 or 1000.");
}
if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 100) {
  throw new Error("K23_LOAD_CONCURRENCY must be an integer from 1 to 100.");
}

const target = new URL(base);
const stagingHost = /(^|[.-])staging([.-]|$)/i.test(target.hostname);
if (target.protocol !== "https:" || !stagingHost) {
  throw new Error("Load tests require HTTPS on a clearly named staging hostname; production targets are blocked.");
}
if (!/^[a-zA-Z0-9_-]{1,80}$/.test(prefix)) {
  throw new Error("K23_LOAD_PREFIX may contain only letters, numbers, underscores and hyphens.");
}

const metrics = [];
const request = async (url, options, label) => {
  const start = performance.now();
  try {
    const response = await fetch(url, {
      ...options,
      redirect: "manual",
      signal: AbortSignal.timeout(20000)
    });
    metrics.push({ label, elapsed: performance.now() - start, status: response.status });
    return response;
  } catch {
    metrics.push({ label, elapsed: performance.now() - start, status: 0 });
    return null;
  }
};

const health = await request(base + "/api/health", {}, "health");
if (!health?.ok) {
  throw new Error("Staging health check failed; no student journeys were started.");
}

const started = performance.now();
let nextStudent = 0;
let successfulLogins = 0;
let completedJourneys = 0;

const journey = async index => {
  const username = prefix + String(index + 1).padStart(4, "0");
  const login = await request(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base },
    body: JSON.stringify({ username, password })
  }, "login");
  if (!login?.ok) return;

  successfulLogins++;
  const setCookies = typeof login.headers.getSetCookie === "function"
    ? login.headers.getSetCookie()
    : [login.headers.get("set-cookie") || ""];
  const cookieHeader = setCookies.find(value => /(?:^|[,;\\s])k23_session=/.test(value)) || "";
  const cookieValue = cookieHeader.match(/(?:^|[,;\\s])(k23_session=[^;,\\s]+)/)?.[1];
  if (!cookieValue) {
    metrics.push({ label: "cookie", elapsed: 0, status: 0 });
    return;
  }

  let journeyOk = true;
  for (const [path, label] of [
    ["/api/auth/me", "session"],
    ["/api/exams", "exams"],
    ["/api/results", "results"],
    ["/api/transcript", "transcript"]
  ]) {
    const response = await request(base + path, {
      headers: { Cookie: cookieValue }
    }, label);
    if (!response?.ok) journeyOk = false;
  }
  if (journeyOk) completedJourneys++;
};

const workers = Array.from({ length: Math.min(concurrency, users) }, async () => {
  while (true) {
    const index = nextStudent++;
    if (index >= users) return;
    await journey(index);
  }
});
await Promise.all(workers);

const duration = (performance.now() - started) / 1000;
const percentile = (values, p) => values.length
  ? values.slice().sort((a, b) => a - b)[Math.min(values.length - 1, Math.ceil(values.length * p) - 1)]
  : 0;
const groups = {};
for (const metric of metrics) (groups[metric.label] ||= []).push(metric);

for (const [label, values] of Object.entries(groups)) {
  const times = values.map(value => value.elapsed);
  const failed = values.filter(value => value.status < 200 || value.status >= 300).length;
  process.stdout.write(JSON.stringify({
    label,
    requests: values.length,
    failures: failed,
    p50_ms: Math.round(percentile(times, 0.50)),
    p95_ms: Math.round(percentile(times, 0.95)),
    p99_ms: Math.round(percentile(times, 0.99)),
    max_ms: Math.round(Math.max(...times))
  }) + "\n");
}

const failedRequests = metrics.filter(value => value.status < 200 || value.status >= 300).length;
const summary = {
  virtual_students: users,
  max_concurrent_journeys: Math.min(concurrency, users),
  successful_logins: successfulLogins,
  completed_journeys: completedJourneys,
  total_requests: metrics.length,
  failed_requests: failedRequests,
  duration_seconds: Number(duration.toFixed(2))
};
process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
if (failedRequests || completedJourneys !== users) process.exitCode = 1;
