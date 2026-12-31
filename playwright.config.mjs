import { defineConfig } from "@playwright/test";
export default defineConfig({
 testDir: "./e2e",
 fullyParallel: false,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: [["list"],["html",{outputFolder:"playwright-report",open:"never"}]],
 use: { baseURL: process.env.K23_E2E_URL || "https://kefitegna23-preparatory-school-staging.cher8296.workers.dev", trace:"retain-on-failure", screenshot:"only-on-failure", video:"retain-on-failure" },
});
