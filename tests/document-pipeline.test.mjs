import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync("worker/index.js", "utf8");
const migration = readFileSync("migrations/0016_no_card_d1_file_storage.sql", "utf8");

test("server PDF export is authenticated and bounded", () => {
  const route = worker.indexOf('if(u.pathname==="/api/admin/reports/pdf"&&req.method==="POST")');
  assert.notEqual(route, -1, "Server PDF endpoint must exist");
  const auth = worker.lastIndexOf('if(!user)return json({error:"Authentication required"},401);', route);
  assert.notEqual(auth, -1, "PDF route must be behind session authentication");
  const section = worker.slice(route, worker.indexOf("const resourceFile", route));
  assert.match(section, /canManageSchoolNow/);
  assert.match(section, /b\.rows\.length>1000/);
  assert.match(section, /b\.columns\.length>10/);
  assert.match(section, /application\/pdf/);
  assert.match(section, /Cache-Control":"private, no-store/);
});

test("PDF pipeline embeds a pinned Ethiopic-capable font", () => {
  assert.match(worker, /NotoSansEthiopic/);
  assert.match(worker, /fontResponse\.ok/);
  assert.match(worker, /doc\.registerFontkit\(fontkit\)/);
  assert.match(worker, /doc\.embedFont\(fontBytes,\{subset:true\}\)/);
});

test("document uploads validate content signatures and enforce bounded storage", () => {
  assert.match(worker, /Only verified PDF, JPEG, PNG and WebP files are accepted/);
  assert.match(worker, /file\.size>2\*1024\*1024/);
  assert.match(worker, /K23_FILE_STORAGE_LIMIT=400\*1024\*1024/);
  assert.match(worker, /INSERT INTO file_storage_objects/);
  assert.match(worker, /await env\.DB\.batch\(statements\)/);
  assert.match(worker, /X-Content-Type-Options":"nosniff/);
  assert.match(migration, /FOREIGN KEY\(file_id\) REFERENCES file_storage_objects\(file_id\) ON DELETE CASCADE/);
  assert.match(migration, /CHECK\(length\(chunk_data\) BETWEEN 1 AND 49152\)/);
});

test("resource downloads require an authenticated user and approved publication", () => {
  const route = worker.indexOf('const resourceFile=u.pathname.match(/^\\/api\\/resources\\/');
  assert.notEqual(route, -1);
  const section = worker.slice(route, worker.indexOf("if(admissionDocs", route));
  assert.match(section, /getUser\(req,env\)/);
  assert.match(section, /review_status!=="approved"/);
  assert.match(section, /status!=="published"/);
  assert.match(section, /Cache-Control":"private, no-store/);
});
