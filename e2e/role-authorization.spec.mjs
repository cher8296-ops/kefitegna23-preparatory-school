import { test, expect } from "@playwright/test";

const roles = [
  {
    name: "student",
    username: process.env.K23_E2E_STUDENT_USERNAME,
    password: process.env.K23_E2E_STUDENT_PASSWORD,
    allowed: ["/api/exams", "/api/results", "/api/timetable/me?date=2026-12-31"],
    denied: ["/api/admin/users", "/api/admin/attendance", "/api/proctor/exams"]
  },
  {
    name: "teacher",
    username: process.env.K23_E2E_TEACHER_USERNAME,
    password: process.env.K23_E2E_TEACHER_PASSWORD,
    allowed: ["/api/timetable/me?date=2026-12-31", "/api/admin/attendance", "/api/admin/timetable"],
    denied: ["/api/admin/users", "/api/proctor/exams"]
  },
  {
    name: "admin",
    username: process.env.K23_E2E_ADMIN_USERNAME,
    password: process.env.K23_E2E_ADMIN_PASSWORD,
    allowed: ["/api/admin/users", "/api/admin/attendance", "/api/admin/timetable", "/api/admin/appeals", "/api/proctor/exams"],
    denied: []
  },
  {
    name: "proctor",
    username: process.env.K23_E2E_PROCTOR_USERNAME,
    password: process.env.K23_E2E_PROCTOR_PASSWORD,
    allowed: ["/api/proctor/exams", "/api/operations/access"],
    denied: ["/api/admin/users", "/api/admin/attendance"]
  }
];

for (const role of roles) {
  test(`${role.name}: authenticated role scope and API authorization`, async ({ request, baseURL }) => {
    test.skip(!role.username || !role.password, `Set staging-only K23_E2E_${role.name.toUpperCase()}_USERNAME and PASSWORD secrets.`);
    const login = await request.post(`${baseURL}/api/auth/login`, {
      headers: { Origin: baseURL },
      data: { username: role.username, password: role.password }
    });
    expect(login.status(), "role login must succeed").toBe(200);
    const loginBody = await login.json();
    expect(loginBody.user?.role).toBe(role.name);
    const me = await request.get(`${baseURL}/api/auth/me`);
    expect(me.status()).toBe(200);
    expect((await me.json()).user.role).toBe(role.name);

    for (const path of role.allowed) {
      const response = await request.get(`${baseURL}${path}`);
      expect(response.status(), `${role.name} should access ${path}`).toBe(200);
    }
    for (const path of role.denied) {
      const response = await request.get(`${baseURL}${path}`);
      expect([401, 403, 404], `${role.name} must not access ${path}`).toContain(response.status());
    }
    const logout = await request.post(`${baseURL}/api/auth/logout`, { headers: { Origin: baseURL } });
    expect(logout.status()).toBe(200);
    const afterLogout = await request.get(`${baseURL}/api/auth/me`);
    expect(afterLogout.status()).toBe(401);
  });
}

test("guardian: separate guardian session, linked wards and logout", async ({ request, baseURL }) => {
  const username = process.env.K23_E2E_GUARDIAN_USERNAME;
  const password = process.env.K23_E2E_GUARDIAN_PASSWORD;
  test.skip(!username || !password, "Set staging-only K23_E2E_GUARDIAN_USERNAME and PASSWORD secrets.");
  const login = await request.post(`${baseURL}/api/guardian/login`, {
    headers: { Origin: baseURL },
    data: { username, password }
  });
  expect(login.status()).toBe(200);
  expect((await login.json()).guardian?.id).toBeTruthy();
  const me = await request.get(`${baseURL}/api/guardian/me`);
  expect(me.status()).toBe(200);
  const wards = await request.get(`${baseURL}/api/guardian/wards`);
  expect(wards.status()).toBe(200);
  expect(Array.isArray((await wards.json()).wards)).toBe(true);
  const logout = await request.post(`${baseURL}/api/guardian/logout`, { headers: { Origin: baseURL } });
  expect(logout.status()).toBe(200);
  expect((await request.get(`${baseURL}/api/guardian/me`)).status()).toBe(401);
});

test("anonymous requests cannot read any protected role portal APIs", async ({ request, baseURL }) => {
  for (const path of [
    "/api/auth/me", "/api/exams", "/api/results", "/api/admin/users",
    "/api/admin/attendance", "/api/admin/timetable", "/api/proctor/exams",
    "/api/operations/access", "/api/guardian/me", "/api/guardian/wards"
  ]) {
    const response = await request.get(`${baseURL}${path}`);
    expect([401, 403], `anonymous request must be denied for ${path}`).toContain(response.status());
  }
});
