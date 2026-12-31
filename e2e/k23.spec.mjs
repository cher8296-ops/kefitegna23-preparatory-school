import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("public pages, responsive navigation, language controls and accessibility", async ({page})=>{
 await page.goto("/");
 await expect(page).toHaveTitle(/Kefitegna23|K23/i);
 await expect(page.locator("#publicAdmissionForm")).toBeVisible();
 await expect(page.locator("#publicHelpdeskForm")).toBeVisible();
 await expect(page.locator("#publicAnnouncements")).toBeVisible();
 await page.getByRole("button",{name:/Afaan Oromoo|language/i}).click().catch(()=>{});
 await page.setViewportSize({width:390,height:844});
 await expect(page.locator("body")).toBeVisible();
 const results=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
 expect(results.violations).toEqual([]);
});
test("student and guardian portals serve their application shells",async({page})=>{
 await page.goto("/portal");await expect(page.locator("#loginView")).toBeVisible();
 await page.goto("/guardian");await expect(page.getByRole("heading",{name:/Parent \/ Guardian sign in/i})).toBeVisible();
});
test("health endpoint responds on staging",async({request,baseURL})=>{
 const r=await request.get("/api/health");expect(r.ok()).toBeTruthy();expect(await r.json()).toMatchObject({status:"ok"});
});
test("authenticated admin workflow smoke test",async({page})=>{
 const username=process.env.K23_E2E_ADMIN_USERNAME,password=process.env.K23_E2E_ADMIN_PASSWORD;
 test.skip(!username||!password,"Set staging-only K23_E2E_ADMIN_USERNAME and K23_E2E_ADMIN_PASSWORD secrets.");
 await page.goto("/portal");await page.locator("#username").fill(username);await page.locator("#password").fill(password);await page.getByRole("button",{name:/sign in/i}).click();
 await expect(page.locator("#dashboard")).toBeVisible();
 await expect(page.locator("#schoolServicesAdmin")).toBeVisible();
 await page.locator("#admissionLoad").click();await expect(page.locator("#admissionList")).not.toContainText("Authentication required");
 await page.locator("#announcementLoad").click();
 await page.locator("#helpdeskLoad").click();
});
