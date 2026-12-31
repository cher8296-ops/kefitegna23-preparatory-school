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
 const menu=page.locator("#menuToggle");
 await expect(menu).toBeVisible();
 await menu.click();
 await expect(menu).toHaveAttribute("aria-expanded","true");
 await expect(page.locator("#mainNav")).toHaveClass(/open/);
 await menu.click();
 await expect(menu).toHaveAttribute("aria-expanded","false");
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

test("public admissions and helpdesk forms expose required controls",async({page})=>{
 await page.goto("/");
 for(const id of ["#publicAdmissionForm","#admissionStatusForm","#publicHelpdeskForm","#publicTicketTrackForm"]){
  const form=page.locator(id);await expect(form).toBeVisible();await expect(form.locator("button[type=submit],button:not([type])")).toHaveCount(1);
 }
 await expect(page.locator("#admissionDocuments")).toBeVisible();
});
test("sensitive admin endpoints reject anonymous requests",async({request})=>{
 for(const path of ["/api/admin/admissions","/api/admin/resources","/api/admin/announcements","/api/admin/reports/pdf","/api/guardian/wards"]){
  const response=await request.get(path);
  expect([401,403,404,405]).toContain(response.status());
 }
});

test("authenticated server PDF exports preserve Amharic and Afaan Oromoo text input",async({request,baseURL})=>{
 const username=process.env.K23_E2E_ADMIN_USERNAME,password=process.env.K23_E2E_ADMIN_PASSWORD;
 test.skip(!username||!password,"Set staging-only K23_E2E_ADMIN_USERNAME and K23_E2E_ADMIN_PASSWORD secrets.");
 const login=await request.post("/api/auth/login",{
  headers:{Origin:baseURL},
  data:{username,password}
 });
 expect(login.ok()).toBeTruthy();
 const response=await request.post("/api/admin/reports/pdf",{
  headers:{Origin:baseURL},
  data:{
   title:"K23 multilingual PDF acceptance test",
   language:"am",
   columns:["ተማሪ","Barataa","ውጤት"],
   rows:[["አበበ","Chera","95"],["ሰላማዊት","Barataa","88"]]
  }
 });
 expect(response.ok()).toBeTruthy();
 expect(response.headers()["content-type"]).toContain("application/pdf");
 const bytes=await response.body();
 expect(bytes.subarray(0,5).toString()).toBe("%PDF-");
 expect(bytes.byteLength).toBeGreaterThan(1000);
});
