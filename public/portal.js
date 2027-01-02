const API="/api";let me=null,current=null,timer=null,language="en";const $=id=>document.getElementById(id);
async function api(path,opts={}){const r=await fetch(API+path,{...opts,credentials:"same-origin",headers:{"Content-Type":"application/json",...(opts.headers||{})}});const d=await r.json().catch(()=>({error:"Unexpected server response"}));if(!r.ok)throw Error(d.error||"Request failed");return d}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const xmlEsc=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
function crc32(bytes){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
function makeStoredZip(files){
 const enc=new TextEncoder(),local=[],central=[];let offset=0;
 const u16=(view,pos,val)=>view.setUint16(pos,val,true),u32=(view,pos,val)=>view.setUint32(pos,val>>>0,true);
 for(const [name,content] of files){
  const nameBytes=enc.encode(name),data=typeof content==="string"?enc.encode(content):content,crc=crc32(data);
  const localHeader=new Uint8Array(30+nameBytes.length),lv=new DataView(localHeader.buffer);
  u32(lv,0,0x04034b50);u16(lv,4,20);u16(lv,6,0x0800);u16(lv,8,0);u32(lv,14,crc);u32(lv,18,data.length);u32(lv,22,data.length);u16(lv,26,nameBytes.length);localHeader.set(nameBytes,30);
  local.push(localHeader,data);
  const centralHeader=new Uint8Array(46+nameBytes.length),cv=new DataView(centralHeader.buffer);
  u32(cv,0,0x02014b50);u16(cv,4,20);u16(cv,6,20);u16(cv,8,0x0800);u16(cv,10,0);u32(cv,16,crc);u32(cv,20,data.length);u32(cv,24,data.length);u16(cv,28,nameBytes.length);u32(cv,42,offset);centralHeader.set(nameBytes,46);central.push(centralHeader);offset+=localHeader.length+data.length;
 }
 const centralSize=central.reduce((n,x)=>n+x.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);
 u32(ev,0,0x06054b50);u16(ev,8,files.length);u16(ev,10,files.length);u32(ev,12,centralSize);u32(ev,16,offset);
 return new Blob([...local,...central,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function pdfBytes(parts){const length=parts.reduce((n,p)=>n+p.length,0),out=new Uint8Array(length);let at=0;for(const part of parts){out.set(part,at);at+=part.length}return out}
function pdfAscii(value){return new TextEncoder().encode(value)}
async function downloadTablePdf(filename,title,columns,rows,summary=[]){
 const payload={title,language,columns,rows:summary.length?[[summary.map(String).join(" · ")],...rows]:rows};
 const response=await fetch(API+"/admin/reports/pdf",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
 if(!response.ok){const d=await response.json().catch(()=>({error:"Server PDF generation failed."}));throw Error(d.error||"Server PDF generation failed.");}
 const blob=await response.blob();if(blob.type!=="application/pdf")throw Error("The server did not return a PDF file.");
 const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function downloadXlsx(filename,sheetName,rows){
 const cols=Math.max(1,...rows.map(row=>row.length));
 const colName=n=>{let s="";for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
 const sheetRows=rows.map((row,ri)=>'<row r="'+(ri+1)+'">'+row.map((value,ci)=>{const ref=colName(ci)+(ri+1);if(typeof value==="number"&&Number.isFinite(value))return '<c r="'+ref+'"><v>'+value+'</v></c>';return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEsc(value)+'</t></is></c>'}).join("")+'</row>').join("");
 const safeName=String(sheetName||"Report").replace(/[\\/?*\\[\\]:]/g," ").slice(0,31)||"Report";
 const files=[
  ["[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
  ["_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ["xl/workbook.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="'+xmlEsc(safeName)+'" sheetId="1" r:id="rId1"/></sheets></workbook>'],
  ["xl/_rels/workbook.xml.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
  ["xl/worksheets/sheet1.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+sheetRows+'</sheetData></worksheet>']
 ];
 const blob=makeStoredZip(files),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function view(id){["loginView","dashboard","examView"].forEach(x=>$(x).classList.toggle("hidden",x!==id))}
$("year").textContent=new Date().getFullYear();
const am={ "Secure learning environment":"ደህንነቱ የተጠበቀ የትምህርት አካባቢ","Your learning. Your progress.":"የእርስዎ ትምህርት፣ የእርስዎ እድገት።","Access scheduled assessments, complete online examinations and review released results.":"የተዘጋጁ ፈተናዎችን ይመልከቱ፣ የመስመር ላይ ፈተና ይውሰዱ እና የተገለጹ ውጤቶችን ይመልከቱ።","STUDENT & STAFF ACCESS":"የተማሪና የሰራተኛ መግቢያ","Sign in to TMS":"ወደ TMS ይግቡ","Username / Student ID":"የተጠቃሚ ስም / የተማሪ መለያ","Password":"የይለፍ ቃል","Sign in securely":"በደህንነት ይግቡ","Accounts are issued by the school administration. Never share your password.":"መለያዎች በትምህርት ቤቱ አስተዳደር ይሰጣሉ። የይለፍ ቃልዎን ለማንም አያጋሩ።","Dashboard":"ዳሽቦርድ","Authenticated session":"የተረጋገጠ መግቢያ","Examinations":"ፈተናዎች","Results":"ውጤቶች","Staff tools":"የሰራተኞች መሳሪያዎች","Help":"እገዛ","Available examinations":"የሚገኙ ፈተናዎች","Refresh":"አድስ","My results":"የእኔ ውጤቶች","School administration tools":"የትምህርት ቤት አስተዳደር መሳሪያዎች","Create student or teacher":"ተማሪ ወይም መምህር ይፍጠሩ","Full name":"ሙሉ ስም","Email (optional)":"ኢሜይል (አማራጭ)","Role":"ሚና","Student":"ተማሪ","Teacher":"መምህር","Grade (students)":"ክፍል (ለተማሪዎች)","Section":"ሴክሽን","Create account":"መለያ ይፍጠሩ","Create examination":"ፈተና ይፍጠሩ","Exam title":"የፈተና ርዕስ","Subject":"ትምህርት ዓይነት","Grade":"ክፍል","Duration (minutes)":"የፈተና ቆይታ (ደቂቃ)","Opens at (local time)":"የሚጀምርበት ሰዓት","Closes at (local time)":"የሚያበቃበት ሰዓት","Instructions":"መመሪያዎች","Create draft exam":"ረቂቅ ፈተና ይፍጠሩ","Add a question":"ጥያቄ ያክሉ","Question":"ጥያቄ","Type":"ዓይነት","Multiple choice":"ብዙ ምርጫ","True / False":"እውነት / ሐሰት","Written answer":"የጽሑፍ መልስ","Options (MCQ only, separate with |)":"ምርጫዎች (ለብዙ ምርጫ ብቻ፣ በ | ይለዩ)","Correct answer (leave blank for written)":"ትክክለኛ መልስ (ለጽሑፍ ባዶ ይተዉ)","Points":"ነጥቦች","Publish examination":"ፈተናን ያትሙ","Publish exam":"ፈተናን ያትሙ","Recent examination submissions":"የቅርብ ጊዜ የፈተና ማስረከቢያዎች","Refresh results":"ውጤቶችን አድስ","Guidelines":"መመሪያዎች","Use only your own account and do not share your password.":"የራስዎን መለያ ብቻ ይጠቀሙ፤ የይለፍ ቃልዎን አያጋሩ።","Read all instructions before starting an assessment.":"ፈተና ከመጀመርዎ በፊት ሁሉንም መመሪያዎች ያንብቡ።","Submit before the timer expires.":"ጊዜው ከማለቁ በፊት ያስገቡ።","Contact school administration if you experience a technical issue.":"የቴክኒክ ችግር ካጋጠመዎት የትምህርት ቤቱን አስተዳደር ያነጋግሩ።","ONLINE ASSESSMENT":"የመስመር ላይ ፈተና","Submit examination":"ፈተናን ያስገቡ","Sign out":"ውጣ","View & start":"ይመልከቱና ይጀምሩ","No examinations are currently available.":"በአሁኑ ጊዜ ምንም ፈተና የለም።","No results yet.":"እስካሁን ውጤት የለም።","No submissions yet.":"እስካሁን ማስረከቢያ የለም።","Loading…":"በመጫን ላይ…","Signing in…":"በመግባት ላይ…","Account created. Share the temporary password securely.":"መለያው ተፈጥሯል። ጊዜያዊ የይለፍ ቃሉን በደህንነት ያጋሩ።","Draft created.":"ረቂቅ ፈተና ተፈጥሯል።","Question added.":"ጥያቄ ተጨምሯል።","Examination published.":"ፈተናው ታትሟል።","Awaiting grading":"ውጤት እየተጠበቀ ነው","Start this examination now?":"ይህን ፈተና አሁን ይጀምሩ?","Submit now? You cannot change your answers afterwards.":"አሁን ያስገቡ? ከዚያ በኋላ መልሶችን መቀየር አይችሉም።","Submitting…":"በማስገባት ላይ…","Examination submitted and automatically marked.":"ፈተናው ተልኳል እና በራስ-ሰር ተመዝኗል።","Submitted. Written answers await teacher marking.":"ተልኳል። የጽሑፍ መልሶች የመምህር ምዘና ይጠብቃሉ።"};
const fromAm=Object.fromEntries(Object.entries(am).map(([en,amh])=>[amh,en]));
function translatePage(){const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){const raw=n.nodeValue,trim=raw.trim();if(!trim)continue;let next=trim;if(language==="am")next=am[trim]||trim;else if(language==="en")next=n.parentElement?.dataset?.en||fromAm[trim]||trim;else next=n.parentElement?.dataset?.om||fromAm[trim]||trim;n.nodeValue=raw.replace(trim,next)}document.querySelectorAll("input,textarea").forEach(el=>{const v=el.getAttribute("placeholder");if(v)el.setAttribute("placeholder",language==="am"?(am[v]||v):language==="en"?(fromAm[v]||v):v)});document.documentElement.lang=language}
$("lang").onclick=()=>{language=language==="en"?"om":language==="om"?"am":"en";$("lang").textContent=language==="en"?"Afaan Oromoo":language==="om"?"አማርኛ":"English";translatePage()};
$("loginForm").onsubmit=async e=>{e.preventDefault();$("loginMessage").textContent="Signing in…";try{me=(await api("/auth/login",{method:"POST",body:JSON.stringify({username:$("username").value.trim(),password:$("password").value})})).user;await dashboard()}catch(x){$("loginMessage").textContent=x.message}};
$("logout").onclick=async()=>{try{await api("/auth/logout",{method:"POST",body:"{}"})}catch{}me=null;$("logout").classList.add("hidden");view("loginView")};
async function dashboard(){view("dashboard");$("logout").classList.remove("hidden");const roleSelect=$("userForm").elements.role;const teacherOption=[...roleSelect.options].find(o=>o.value==="teacher");if(me.role==="teacher"){if(teacherOption)teacherOption.disabled=true;roleSelect.value="student";$("userForm").querySelector("h3").textContent="Create student account"}else{if(teacherOption)teacherOption.disabled=false;$("userForm").querySelector("h3").textContent="Create student or teacher"}$("welcome").textContent="Welcome, "+me.full_name;$("profile").textContent=[me.username,me.role,me.grade&&("Grade "+me.grade),me.section&&("Section "+me.section)].filter(Boolean).join(" · ");$("staffTab").classList.toggle("hidden",!["admin","teacher"].includes(me.role));await exams();await results();await loadStudentCertificates();$("analyticsTab").classList.toggle("hidden",!["admin","teacher"].includes(me.role));operationsPanel?.classList.toggle("hidden",me.role!=="admin");try{const access=await api("/operations/access");canManageSchoolUI=access.is_admin||access.roles.some(r=>r.role_code==="portal_manager"&&r.scope_type==="school");$("staffTab").classList.toggle("hidden",!["admin","teacher"].includes(me.role)&&!canManageSchoolUI);const canOperate=access.is_admin||access.roles.some(r=>["proctor","test_center_coordinator","supervisor","technology_monitor"].includes(r.role_code));$("operationsTab").classList.toggle("hidden",!canOperate)}catch{$("operationsTab").classList.add("hidden")}if(me.role==="admin"){loadRoleAssignments();loadVenues()}}
async function loadStudentCertificates(){
 const box=$("studentCertificateList");if(!box||me?.role!=="student")return;
 box.textContent="Loading certificate requests…";
 try{
  const d=await api("/certificates/requests");box.replaceChildren();
  if(!d.requests?.length){box.textContent="No certificate requests yet.";return;}
  for(const item of d.requests){
   const card=document.createElement("article");card.className="exam-card";
   const title=document.createElement("strong");title.textContent=item.certificate_type.replaceAll("_"," ")+" · "+item.status;card.append(title);
   const purpose=document.createElement("p");purpose.textContent=item.purpose;card.append(purpose);
   if(item.registrar_note){const note=document.createElement("p");note.textContent="Registrar: "+item.registrar_note;card.append(note)}
   if(item.certificate_no){const cert=document.createElement("p");cert.textContent="Certificate number: "+item.certificate_no+" · Verification code: "+item.verification_code;card.append(cert)}
   box.append(card);
  }
 }catch(error){box.textContent=error.message}
}
$("certificateRequestForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const msg=$("certificateRequestMsg");msg.textContent="Submitting…";
 try{await api("/certificates/requests",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});msg.textContent="Certificate request submitted for registrar review.";e.currentTarget.reset();await loadStudentCertificates()}
 catch(error){msg.textContent=error.message}
});
let latestAcademicReport=null;
async function loadAcademicReport(){
 const msg=$("academicReportMessage"),summary=$("academicReportSummary"),classes=$("academicClassReport"),subjects=$("academicSubjectReport");
 if(!msg||!summary||!classes||!subjects)return;
 msg.textContent="Loading academic performance…";summary.replaceChildren();classes.replaceChildren();subjects.replaceChildren();
 try{
  const d=await api("/admin/academic-reports");latestAcademicReport=d;
  const metrics=[["Active students",d.summary?.students??0],["Active teachers",d.summary?.teachers??"—"],["Class / section groups",d.classes?.length??0],["Subjects analysed",d.subjects?.length??0]];
  for(const [label,value] of metrics){const card=document.createElement("article");card.className="analytics-kpi";const strong=document.createElement("strong");strong.textContent=String(value);const small=document.createElement("span");small.textContent=label;card.append(strong,small);summary.append(card)}
  const heading=document.createElement("h4");heading.textContent="Class and section comparison";classes.append(heading);
  const table=document.createElement("table");table.className="data-table";const head=document.createElement("tr");
  for(const label of ["Grade","Section","Subject","Students","Attempts","Graded","Average %","Pass %"]){const th=document.createElement("th");th.textContent=label;head.append(th)}
  const thead=document.createElement("thead");thead.append(head);table.append(thead);const tbody=document.createElement("tbody");
  for(const row of d.classes||[]){const tr=document.createElement("tr");for(const value of [row.grade,row.section,row.subject,row.students,row.attempts,row.graded,row.average_percent??"—",row.pass_rate??"—"]){const td=document.createElement("td");td.textContent=String(value??"—");tr.append(td)}tbody.append(tr)}
  table.append(tbody);classes.append(table);
  const sh=document.createElement("h4");sh.textContent="Subject analysis";subjects.append(sh);
  const st=document.createElement("table");st.className="data-table";const sr=document.createElement("tr");
  for(const label of ["Subject","Attempts","Graded","Average %"]){const th=document.createElement("th");th.textContent=label;sr.append(th)}
  const sth=document.createElement("thead");sth.append(sr);st.append(sth);const sb=document.createElement("tbody");
  for(const row of d.subjects||[]){const tr=document.createElement("tr");for(const value of [row.subject,row.attempts,row.graded,row.average_percent??"—"]){const td=document.createElement("td");td.textContent=String(value??"—");tr.append(td)}sb.append(tr)}
  st.append(sb);subjects.append(st);
  $("academicReportXlsx").disabled=false;$("academicReportPdf").disabled=false;msg.textContent="Report generated. Only graded attempts contribute to averages.";
 }catch(error){msg.textContent=error.message}
}
$("academicReportLoad")?.addEventListener("click",loadAcademicReport);
$("academicReportXlsx")?.addEventListener("click",()=>{
 if(!latestAcademicReport)return;
 const rows=[["Grade","Section","Subject","Students","Attempts","Graded","Average %","Pass %"],...(latestAcademicReport.classes||[]).map(x=>[x.grade,x.section,x.subject,x.students,x.attempts,x.graded,x.average_percent??"",x.pass_rate??""])];
 downloadXlsx("k23-class-performance.xlsx","Class performance",rows);
});
$("academicReportPdf")?.addEventListener("click",async()=>{
 if(!latestAcademicReport)return;
 const rows=(latestAcademicReport.classes||[]).map(x=>[x.grade,x.section,x.subject,x.students,x.attempts,x.graded,x.average_percent??"",x.pass_rate??""]);
 try{await downloadTablePdf("k23-class-performance.pdf","K23 Class & Subject Performance",["Grade","Section","Subject","Students","Attempts","Graded","Average %","Pass %"],rows,["Generated "+new Date(latestAcademicReport.generated_at*1000).toLocaleString()]);}
 catch(error){$("academicReportMessage").textContent=error.message}
});
$("refresh").onclick=exams;
let availableExams=[];
async function exams(){
 const box=$("examList");box.textContent="Loading…";
 try{
  const d=await api("/exams");availableExams=d.exams||[];
  box.innerHTML=d.exams.length?d.exams.map(x=>'<article class="exam-card"><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.subject)+' · Grade '+esc(x.grade)+' · '+x.duration_minutes+' minutes</p><p>Opens: '+new Date(x.opens_at*1000).toLocaleString()+'</p>'+(x.registration_required?'<p class="muted">'+(x.registered?'Registration confirmed':'Registration required before starting')+'</p>':'')+'<div id="register-'+esc(x.id)+'" class="registration-control"></div></div>'+(x.registration_required&&!x.registered?'<button data-register="'+esc(x.id)+'">Register</button>':'<button data-start="'+esc(x.id)+'">View & start</button>')+'</article>').join(""):"<p class='muted'>No examinations are currently available.</p>";
  box.querySelectorAll("[data-start]").forEach(b=>b.onclick=()=>start(b.dataset.start));
  box.querySelectorAll("[data-register]").forEach(b=>b.onclick=async()=>{
   const id=b.dataset.register,holder=$("register-"+b.dataset.register);
   try{
    const sessions=await api("/exams/"+encodeURIComponent(id)+"/sessions");
    holder.innerHTML=sessions.sessions.length?'<label>Choose session<select><option value="">Select a session</option>'+sessions.sessions.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.session_name)+' · '+new Date(x.starts_at*1000).toLocaleString()+' · '+esc(x.venue_name||"Online")+' · seats '+(x.seats_available??"unlimited")+'</option>').join("")+'</select></label>':"<p class='muted'>No scheduled sessions. Register for the online examination.</p>";
    holder.innerHTML+='<button type="button">Confirm registration</button><p class="message"></p>';
    holder.querySelector("button").onclick=async()=>{
     const session=holder.querySelector("select")?.value||null;
     try{await api("/exams/"+encodeURIComponent(id)+"/register",{method:"POST",body:JSON.stringify({session_id:session})});holder.textContent="Registration confirmed.";await exams()}
     catch(e){holder.querySelector(".message").textContent=e.message}
    };
   }catch(e){holder.textContent=e.message}
  });
 }catch(e){box.textContent=e.message}
}
async function results(){
 try{
  const d=await api("/results");
  $("resultList").innerHTML=d.results.length?d.results.map(r=>{
   const released=r.status==="graded"&&r.score!==null;
   let state=r.status==="graded_pending_release"?"Marked — awaiting school release":r.status==="submitted"?"Submitted — awaiting teacher marking":r.status;
   let score=released?("Score: "+esc(r.score)+" / "+esc(r.max_score)+" · "+esc(r.percentage??(Number(r.score)*100/Math.max(1,Number(r.max_score))).toFixed(2))+"% · "+(r.outcome==="passed"?"PASS":"FAIL")):state;
   return "<article class=\"result-card\"><p><b>"+esc(r.title)+"</b> — "+score+" <span class=\"muted\">("+esc(r.status)+")</span></p>"+(released&&r.teacher_feedback?"<p>Teacher feedback: "+esc(r.teacher_feedback)+"</p>":"")+(released?"<p>Submitted: "+esc(r.submitted_at?new Date(r.submitted_at*1000).toLocaleString():"—")+"</p><button type=\"button\" data-appeal=\""+esc(r.attempt_id)+"\">Appeal this result</button>":"")+"</article>";
  }).join(""):"<p class=\"muted\">No results yet.</p>";
  $("resultList").querySelectorAll("[data-appeal]").forEach(b=>b.onclick=()=>{$("appealForm").elements.attempt_id.value=b.dataset.appeal;$("appealForm").scrollIntoView({behavior:"smooth",block:"center"})});
 }catch(e){$("resultList").textContent=e.message}
}
async function loadTranscript(){try{const d=await api("/transcript");$("transcriptList").innerHTML=d.records.length?'<p><b>'+esc(d.student.full_name)+'</b> · '+esc(d.student.student_id)+' · Grade '+esc(d.student.grade||"—")+' / '+esc(d.student.section||"—")+'</p><table><thead><tr><th>Examination</th><th>Subject</th><th>Score</th><th>Status</th></tr></thead><tbody>'+d.records.map(r=>'<tr><td>'+esc(r.title)+'</td><td>'+esc(r.subject)+'</td><td>'+(r.score===null?"Not released":esc(r.score)+" / "+esc(r.max_score)+" · "+esc(r.percentage??"—")+"% · "+(r.outcome==="passed"?"PASS":"FAIL"))+'</td><td>'+esc(r.status)+'</td></tr>').join("")+'</tbody></table>':"<p>No transcript records yet.</p>"}catch(e){$("transcriptList").textContent=e.message}}
$("transcriptRefresh").onclick=loadTranscript;
async function loadStudentDirectory(){try{const q=new URLSearchParams();if($("directoryGrade").value.trim())q.set("grade",$("directoryGrade").value.trim());if($("directorySection").value.trim())q.set("section",$("directorySection").value.trim());if($("directoryActive").value!=="")q.set("active",$("directoryActive").value);const d=await api("/admin/students?"+q.toString());$("directoryList").innerHTML=d.students.length?'<p>'+d.total+' student records</p><table><thead><tr><th>Student</th><th>Grade / Section</th><th>Email</th><th>Status</th></tr></thead><tbody>'+d.students.map(x=>'<tr><td>'+esc(x.full_name)+'<small>'+esc(x.username)+'</small></td><td>'+esc(x.grade||"—")+' / '+esc(x.section||"—")+'</td><td>'+esc(x.email||"—")+'</td><td>'+(x.active?"Active":"Inactive")+'</td></tr>').join("")+'</tbody></table>':"<p>No students match these filters.</p>"}catch(e){$("directoryList").textContent=e.message}}
$("directoryLoad").onclick=loadStudentDirectory;
async function loadGradebook(){try{const q=new URLSearchParams();if($("gradebookGrade").value.trim())q.set("grade",$("gradebookGrade").value.trim());if($("gradebookSection").value.trim())q.set("section",$("gradebookSection").value.trim());const d=await api("/admin/gradebook?"+q.toString());$("gradebookList").innerHTML=d.records.length?'<p>'+d.summary.students+' students · '+d.summary.graded+' graded · '+d.summary.pending+' pending</p><table><thead><tr><th>Student</th><th>Grade / Section</th><th>Exam</th><th>Score</th><th>Percent</th><th>Status</th></tr></thead><tbody>'+d.records.map(x=>'<tr><td>'+esc(x.full_name)+'<small>'+esc(x.username)+'</small></td><td>'+esc(x.grade||"—")+' / '+esc(x.section||"—")+'</td><td>'+esc(x.exam_title)+'</td><td>'+(x.status==="graded"?esc(x.score)+" / "+esc(x.max_score):"Pending")+'</td><td>'+(x.percentage===null?"—":esc(x.percentage)+"%")+'</td><td>'+esc(x.status)+'</td></tr>').join("")+'</tbody></table>':"<p>No gradebook records match these filters.</p>"}catch(e){$("gradebookList").textContent=e.message}}
$("gradebookLoad").onclick=loadGradebook;
$("gradebookXlsx").onclick=async()=>{try{const q=new URLSearchParams();if($("gradebookGrade").value.trim())q.set("grade",$("gradebookGrade").value.trim());if($("gradebookSection").value.trim())q.set("section",$("gradebookSection").value.trim());const d=await api("/admin/gradebook?"+q.toString());downloadXlsx("k23-gradebook.xlsx","Gradebook",[["Student ID","Student name","Grade","Section","Exam","Subject","Status","Score","Maximum score","Percentage","Pass mark %","Outcome"],...d.records.map(x=>[x.username,x.full_name,x.grade,x.section,x.exam_title,x.subject,x.status,x.score,x.max_score,x.percentage,x.pass_mark_percent,x.outcome||"Pending"])]);}catch(e){$("gradebookList").textContent=e.message}};
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));["exams","results","staff","help","ai","analytics","operations"].forEach(t=>{const el=$(t==="operations"?"operationsPanelView":t+"Panel");if(el)el.classList.toggle("hidden",t!==b.dataset.tab)});if(b.dataset.tab==="operations"){loadOperationalExams();loadOperationalIncidents()}if(b.dataset.tab==="results"){results();loadTranscript()}if(b.dataset.tab==="staff"){staffResults();pendingGrading()}if(b.dataset.tab==="analytics")loadAnalytics()});
$("userForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));try{await api("/admin/users",{method:"POST",body:JSON.stringify(b)});$("userMsg").textContent="Account created. Share the temporary password securely.";e.currentTarget.reset()}catch(x){$("userMsg").textContent=x.message}};
$("examForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const body={...f,registration_required:f.registration_required==="1"?1:0,randomize_questions:f.randomize_questions==="1"?1:0,identity_check_required:f.identity_check_required==="1"?1:0,session_unlock_required:f.session_unlock_required==="1"?1:0,background_information_required:f.background_information_required==="1"?1:0,results_release_mode:f.results_release_mode||"after_grading",duration_minutes:Number(f.duration_minutes),opens_at:Math.floor(new Date(f.opens_at).getTime()/1000),closes_at:Math.floor(new Date(f.closes_at).getTime()/1000)};try{const d=await api("/admin/exams",{method:"POST",body:JSON.stringify(body)});$("examMsg").textContent="Draft created."; $("newExamId").textContent="Exam ID: "+d.id;$("questionForm").elements.exam_id.value=d.id;$("publishId").value=d.id}catch(x){$("examMsg").textContent=x.message}};
$("questionForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const body={prompt:f.prompt,question_type:f.question_type,points:Number(f.points),correct_answer:f.correct_answer,topic:f.topic||"",cognitive_level:f.cognitive_level||"understand"};if(f.question_type==="mcq")body.options=f.options.split("|").map(x=>x.trim()).filter(Boolean);try{await api("/admin/exams/"+encodeURIComponent(f.exam_id)+"/questions",{method:"POST",body:JSON.stringify(body)});$("questionMsg").textContent="Question added." ;e.currentTarget.elements.prompt.value=""}catch(x){$("questionMsg").textContent=x.message}};
$("publishBtn").onclick=async()=>{try{await api("/admin/exams/"+encodeURIComponent($("publishId").value.trim())+"/publish",{method:"POST",body:"{}"});$("publishMsg").textContent="Examination published."}catch(x){$("publishMsg").textContent=x.message}};
async function loadQuestionBank(){
 const box=$("questionBankList");box.textContent="Loading question bank…";
 try{
  const p=new URLSearchParams();
  const subject=$("questionBankSubject").value.trim(),grade=$("questionBankGrade").value.trim(),status=$("questionBankStatus").value;
  if(subject)p.set("subject",subject);if(grade)p.set("grade",grade);if(status)p.set("status",status);
  const d=await api("/admin/question-bank?"+p.toString());
  box.innerHTML=d.items.length?'<div class="analytics-table-wrap"><table><thead><tr><th>Question</th><th>Subject / Grade</th><th>Type</th><th>Topic</th><th>Status</th><th>Review</th><th>Exam</th></tr></thead><tbody>'+d.items.map(x=>'<tr><td>'+esc(x.prompt)+'<small class="muted">'+esc(x.author_name)+' · '+esc(x.difficulty_level||"medium")+' · '+x.points+' point(s)</small></td><td>'+esc(x.subject)+' / '+esc(x.grade)+'</td><td>'+esc(x.question_type)+'</td><td>'+esc(x.topic||"—")+'</td><td>'+esc(x.status)+'</td><td>'+((d.can_review&&x.created_by!==d.current_user_id&&(x.status==="draft"||x.status==="changes_required"))?'<button type="button" class="ghost" data-bank-review="'+esc(x.id)+'" data-status="approved">Approve</button> <button type="button" class="ghost" data-bank-review="'+esc(x.id)+'" data-status="changes_required">Request changes</button>':"—")+'</td><td>'+(x.status==="approved"?'<button type="button" class="ghost" data-bank-add="'+esc(x.id)+'">Add to draft exam</button>':"—")+'</td></tr>').join("")+'</tbody></table></div><p class="muted">Showing '+d.items.length+' of '+d.total+' item(s).</p>':"<p class='muted'>No question-bank items match these filters.</p>";
  box.querySelectorAll("[data-bank-review]").forEach(b=>b.onclick=async()=>{
   const notes=b.dataset.status==="approved"?"Reviewed and approved for reuse.":prompt("Explain what needs to change (at least 10 characters):");
   if(b.dataset.status!=="approved"&&(!notes||notes.trim().length<10))return;
   try{await api("/admin/question-bank/"+encodeURIComponent(b.dataset.bankReview)+"/review",{method:"POST",body:JSON.stringify({status:b.dataset.status,notes})});await loadQuestionBank()}catch(e){alert(e.message)}
  });
  box.querySelectorAll("[data-bank-add]").forEach(b=>b.onclick=async()=>{
   const examId=$("questionBankExamId").value.trim();if(!examId){alert("Enter a draft examination ID first.");return}
   try{await api("/admin/question-bank/"+encodeURIComponent(b.dataset.bankAdd)+"/add-to-exam",{method:"POST",body:JSON.stringify({exam_id:examId})});alert("Approved question added to the draft examination.")}catch(e){alert(e.message)}
  });
 }catch(e){box.textContent=e.message}
}
$("questionBankRefresh").onclick=loadQuestionBank;
$("questionBankSubject").onchange=loadQuestionBank;
$("questionBankGrade").onchange=loadQuestionBank;
$("questionBankStatus").onchange=loadQuestionBank;
$("questionBankForm").onsubmit=async e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));
 const options=f.options.split("|").map(x=>x.trim()).filter(Boolean);
 const payload={subject:f.subject,grade:f.grade,prompt:f.prompt,question_type:f.question_type,correct_answer:f.correct_answer,options,topic:f.topic,learning_outcome:f.learning_outcome,cognitive_level:f.cognitive_level,difficulty_level:f.difficulty_level,points:Number(f.points)};
 if(f.question_type!=="mcq")delete payload.options;
 if(f.question_type==="fill_blank")payload.response_config={accepted_answers:f.accepted_answers.split("|").map(x=>x.trim()).filter(Boolean)};
 if(f.question_type==="matching")payload.response_config={pairs:f.matching_pairs.split("|").map(x=>x.split("=")).filter(x=>x.length===2).map(x=>({left:x[0].trim(),right:x[1].trim()}))};
 try{const d=await api("/admin/question-bank",{method:"POST",body:JSON.stringify(payload)});$("questionBankMsg").textContent="Draft saved. Item ID: "+d.id;e.currentTarget.reset();await loadQuestionBank()}catch(x){$("questionBankMsg").textContent=x.message}
};

// Assessment governance screens (all API routes enforce server-side roles and scopes).
$("blueprintForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));f.pass_mark_percent=Number(f.pass_mark_percent);try{const d=await api("/admin/blueprints",{method:"POST",body:JSON.stringify(f)});$("blueprintMsg").textContent="Blueprint created. ID: "+d.id;$("blueprintSectionForm").elements.blueprint_id.value=d.id}catch(x){$("blueprintMsg").textContent=x.message}};
$("blueprintSectionForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const id=f.blueprint_id;delete f.blueprint_id;f.target_items=Number(f.target_items);f.target_points=Number(f.target_points);try{const d=await api("/admin/blueprints/"+encodeURIComponent(id)+"/sections",{method:"POST",body:JSON.stringify(f)});$("blueprintSectionMsg").textContent="Blueprint section saved: "+d.id}catch(x){$("blueprintSectionMsg").textContent=x.message}};
$("blueprintAttachForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const id=f.exam_id;delete f.exam_id;try{await api("/admin/exams/"+encodeURIComponent(id)+"/blueprint",{method:"POST",body:JSON.stringify(f)});$("blueprintAttachMsg").textContent="Blueprint attached. Publication checks will verify its coverage."}catch(x){$("blueprintAttachMsg").textContent=x.message}};
$("moderationForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const id=f.exam_id;delete f.exam_id;try{const d=await api("/admin/exams/"+encodeURIComponent(id)+"/moderation",{method:"POST",body:JSON.stringify(f)});$("moderationMsg").textContent="Independent review recorded: "+d.outcome}catch(x){$("moderationMsg").textContent=x.message}};
$("accommodationForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const id=f.exam_id;delete f.exam_id;f.extra_time_minutes=Number(f.extra_time_minutes);try{await api("/admin/exams/"+encodeURIComponent(id)+"/accommodations",{method:"POST",body:JSON.stringify(f)});$("accommodationMsg").textContent="Approved accommodation saved."}catch(x){$("accommodationMsg").textContent=x.message}};
$("qualityForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),id=f.get("exam_id"),action=e.submitter?.value||"analysis";try{if(action==="archive"){const d=await api("/admin/exams/"+encodeURIComponent(id)+"/archive",{method:"POST",body:"{}"});$("qualityMsg").textContent="Archive created. SHA-256 checksum: "+d.checksum;return}const d=await api("/admin/exams/"+encodeURIComponent(id)+"/item-analysis");$("qualityMsg").textContent="Analysis based on "+d.graded_attempts+" graded attempts.";$("qualityResults").innerHTML=d.analysis.map(x=>'<p>'+esc(x.prompt)+': difficulty '+esc(x.difficulty_index??"—")+', discrimination '+esc(x.discrimination_index??"—")+'</p>').join("")}catch(x){$("qualityMsg").textContent=x.message}};
$("appealsRefresh").onclick=async()=>{try{const d=await api("/admin/appeals");$("appealsList").innerHTML=d.appeals.length?d.appeals.map(a=>'<article class="grade-card"><h4>'+esc(a.exam_title)+' · '+esc(a.full_name)+'</h4><p>'+esc(a.reason)+'</p><p>Status: '+esc(a.status)+'</p><form data-appeal="'+esc(a.id)+'"><label>Decision<select name="status"><option value="under_review">Under review</option><option value="upheld">Upheld</option><option value="rejected">Rejected</option><option value="closed">Closed</option></select></label><label>Decision notes<textarea name="decision" minlength="10" required></textarea></label><button class="primary">Record decision</button><p class="message"></p></form></article>').join(""):"<p>No appeals.</p>";$("appealsList").querySelectorAll("form[data-appeal]").forEach(form=>form.onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(form));try{await api("/admin/appeals/"+encodeURIComponent(form.dataset.appeal)+"/review",{method:"POST",body:JSON.stringify(b)});form.querySelector(".message").textContent="Decision recorded.";form.querySelector("button").disabled=true}catch(x){form.querySelector(".message").textContent=x.message}})}catch(x){$("appealsList").textContent=x.message}};
$("appealHistoryRefresh").onclick=async()=>{try{const d=await api("/admin/appeal-history");$("appealHistoryList").innerHTML=d.history.map(x=>'<p>'+esc(x.full_name)+': '+esc(x.old_status||"new")+' → '+esc(x.new_status)+' · '+esc(x.decision)+'</p>').join("")||"No appeal history."}catch(x){$("appealHistoryList").textContent=x.message}};
$("feedbackForm").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const id=f.attempt_id;delete f.attempt_id;f.rating=Number(f.rating);f.technical_issue=f.technical_issue==="1";try{await api("/attempts/"+encodeURIComponent(id)+"/feedback",{method:"POST",body:JSON.stringify(f)});$("feedbackMsg").textContent="Thank you. Your feedback has been recorded.";e.currentTarget.reset()}catch(x){$("feedbackMsg").textContent=x.message}};
$("analyticsRefresh").onclick=loadAnalytics;
async function loadAnalytics(){
 const msg=$("analyticsMessage");msg.textContent="Loading analytics…";
 try{
  const d=await api("/admin/analytics");
  $("analyticsScope").textContent=d.scope==="school"?"Whole-school overview":"Your examinations only";
  $("analyticsGenerated").textContent="Generated: "+new Date(d.generated_at*1000).toLocaleString();
  const k=d.summary;
  const cards=[["Students",k.students===null?"Staff-only view":k.students],["Teachers",k.teachers===null?"Staff-only view":k.teachers],["Examinations",k.exams],["Published",k.published_exams],["Submissions",k.attempts],["Students attempted",k.active_students],["Awaiting marking",k.pending],["Graded",k.graded],["Average score",k.average_percent===null?"—":k.average_percent+"%"],["Pass rate",k.pass_rate===null?"—":k.pass_rate+"%"]];
  $("analyticsKpis").innerHTML=cards.map(x=>'<article class="analytics-kpi"><span>'+esc(x[0])+'</span><strong>'+esc(x[1])+'</strong></article>').join("");
  const trend=d.trend||[],max=Math.max(1,...trend.map(x=>x.submissions));
  $("analyticsTrend").innerHTML=trend.length?trend.map(x=>'<div class="analytics-bar-row"><span>'+esc(x.day)+'</span><div class="analytics-track"><i style="width:'+Math.max(3,100*x.submissions/max)+'%"></i></div><b>'+x.submissions+'</b></div>').join(""):"<p class='muted'>No submissions in the last 14 days.</p>";
  $("analyticsExams").innerHTML=d.exams.length?'<div class="analytics-table-wrap"><table><thead><tr><th>Examination</th><th>Attempts</th><th>Graded</th><th>Average</th></tr></thead><tbody>'+d.exams.map(x=>'<tr><td>'+esc(x.title)+'<small class="muted">'+esc(x.subject)+'</small></td><td>'+x.attempts+'</td><td>'+x.graded+'</td><td>'+(x.average_percent===null?"—":x.average_percent+"%")+'</td></tr>').join("")+'</tbody></table></div>':"<p class='muted'>No examinations available for this report.</p>";
  msg.textContent="";
 }catch(e){msg.textContent=e.message}
}
$("staffRefresh").onclick=staffResults;
async function staffResults(){try{const d=await api("/admin/results");$("staffResults").innerHTML=d.results.length?'<table><thead><tr><th>Student</th><th>Exam</th><th>Score</th><th>Status</th></tr></thead><tbody>'+d.results.map(x=>'<tr><td>'+esc(x.full_name)+' ('+esc(x.username)+')</td><td>'+esc(x.title)+'</td><td>'+(x.score===null?"—":x.score+" / "+x.max_score)+'</td><td>'+esc(x.status)+'</td></tr>').join("")+'</tbody></table>':"<p class='muted'>No submissions yet.</p>"}catch(e){$("staffResults").textContent=e.message}}
async function start(id){
 const exam=availableExams.find(x=>x.id===id);
 if(!exam){alert("Examination details are unavailable. Refresh the exam list.");return}
 const now=Math.floor(Date.now()/1000);
 if(now<exam.opens_at){alert("This examination opens at "+new Date(exam.opens_at*1000).toLocaleString()+".");return}
 if(now>=exam.closes_at){alert("The examination closing time has passed.");await exams();return}
 const instructions=exam.instructions||"Answer all questions. Your answers are saved automatically. You can move between questions and return to unanswered items before submitting.";
 const dialog=$("examConfirmDialog"),form=$("examConfirmForm");
 if(!dialog||!form){$("examMessage").textContent="Accessible examination confirmation is unavailable. Please refresh the page or contact school support.";return}
 $("confirmCandidate").textContent=me?.full_name||"—";
 $("confirmStudentId").textContent=me?.username||"—";
 $("confirmGradeSection").textContent=[me?.grade||exam.grade,me?.section].filter(Boolean).join(" / ")||"—";
 $("confirmExamTitle").textContent=exam.title||"—";
 $("confirmSubject").textContent=exam.subject||"—";
 $("confirmDuration").textContent=String(exam.duration_minutes)+" minutes";
 $("confirmWindow").textContent=new Date(exam.opens_at*1000).toLocaleString()+" – "+new Date(exam.closes_at*1000).toLocaleString();
 $("confirmInstructions").textContent=instructions;
 $("confirmError").textContent="";
 const bgFields=$("examBackgroundFields"),codeField=$("examAccessCodeField");bgFields.classList.toggle("hidden",!exam.background_information_required);codeField.classList.toggle("hidden",!exam.identity_check_required);$("examBackgroundLanguage").value="en";$("examTechnicalReady").checked=false;$("examDeclaration").checked=false;$("examAccessCode").value="";
 const savedBg=exam.background_information_required?await api("/exams/"+encodeURIComponent(id)+"/background").catch(()=>null):null;if(savedBg?.submitted){$("examBackgroundLanguage").value=savedBg.response?.exam_language||"en";$("examTechnicalReady").checked=true;$("examDeclaration").checked=true;}
 if(typeof dialog.showModal!=="function"){$("examMessage").textContent="This browser does not support the secure confirmation dialog. Update your browser before starting.";return}
 const confirmed=await new Promise(resolve=>{
  const finish=value=>{dialog.removeEventListener("close",closed);resolve(value)};
  const closed=()=>finish(dialog.returnValue==="start");
  dialog.addEventListener("close",closed,{once:true});
  form.onsubmit=event=>{event.preventDefault();if(event.submitter?.value==="start"){dialog.close("start")}else dialog.close("cancel")};
  dialog.showModal();
  $("examConfirmStart").focus();
 });
 if(!confirmed)return;
 try{
  if(exam.background_information_required)await api("/exams/"+encodeURIComponent(id)+"/background",{method:"POST",body:JSON.stringify({exam_language:$("examBackgroundLanguage").value,technical_ready:$("examTechnicalReady").checked,declaration:$("examDeclaration").checked})});
  await api("/exams/"+encodeURIComponent(id)+"/acknowledge",{method:"POST",body:"{}"});
  current=await api("/exams/"+encodeURIComponent(id)+"/start",{method:"POST",body:JSON.stringify({access_code:$("examAccessCode").value.trim().toUpperCase()})});
  currentQuestionIndex=0;submitting=false;saveInFlight=false;saveQueued=false;
  $("examTitle").textContent=current.exam.title;
  $("examMeta").textContent=current.exam.subject+" · "+current.exam.duration_minutes+" minutes · Candidate: "+(me?.full_name||me?.username||"");
  $("examInstructions").textContent=current.exam.instructions||"Answer all questions and submit before time expires.";
  const q=$("questions");
  q.innerHTML=current.questions.map((x,i)=>{
   const opts=x.question_type==="true_false"?["True","False"]:x.options;
   const answer=(x.question_type==="short_answer"||x.question_type==="fill_blank")
    ?'<textarea name="'+esc(x.id)+'" rows="4" maxlength="5000" aria-label="Answer to question '+(i+1)+'" style="width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:6px"></textarea>'
    :x.question_type==="matching"?'<div class="matching-response">'+(x.response_config?.left_items||[]).map(left=>'<label class="option">'+esc(left)+' <select data-match-question="'+esc(x.id)+'" data-match-left="'+esc(left)+'" aria-label="Match '+esc(left)+'"><option value="">Choose a match</option>'+(x.response_config?.right_options||[]).map(right=>'<option value="'+esc(right)+'">'+esc(right)+'</option>').join("")+'</select></label>').join("")+'</div>'
    :opts.map(o=>'<label class="option"><input type="radio" name="'+esc(x.id)+'" value="'+esc(o)+'"> '+esc(o)+'</label>').join("");
   return '<article class="question" data-question-index="'+i+'" aria-label="Question '+(i+1)+'"><h3>'+(i+1)+". "+esc(x.prompt)+' <span class="muted">('+x.points+' points)</span></h3>'+answer+'</article>';
  }).join("");
  if(current.saved_answers){
   current.questions.forEach(question=>{
    const v=current.saved_answers[question.id];if(v===undefined)return;
    const area=document.querySelector("textarea[name="+CSS.escape(question.id)+"]");
    if(question.question_type==="matching"){
     let matches={};try{matches=JSON.parse(String(v))}catch{}
     document.querySelectorAll('select[data-match-question]').forEach(select=>{if(select.dataset.matchQuestion===question.id)select.value=matches[select.dataset.matchLeft]||""});
     return;
    }
    const radios=[...document.querySelectorAll('input[type="radio"]')].filter(x=>x.name===question.id);
    const selected=radios.find(x=>x.value===String(v));
    if(selected)selected.checked=true;else if(area)area.value=v;
   });
  }
  $("questionNav").innerHTML=current.questions.map((question,i)=>'<button type="button" data-q-index="'+i+'" aria-label="Go to question '+(i+1)+'">'+(i+1)+'</button>').join("");
  $("questionNav").querySelectorAll("[data-q-index]").forEach(button=>button.onclick=()=>showQuestion(Number(button.dataset.qIndex)));
  $("previousQuestion").onclick=()=>showQuestion(currentQuestionIndex-1);
  $("nextQuestion").onclick=()=>showQuestion(currentQuestionIndex+1);
  $("questions").addEventListener("change",onAnswerChanged);
  $("questions").addEventListener("input",onAnswerChanged);
  view("examView");showQuestion(0);countdown(current.expires_at);startAutosave();
  $("examMessage").textContent="Exam started. Answers are saved automatically; check the save status before leaving.";
 }catch(e){current=null;alert(e.message);await exams()}
}
let currentQuestionIndex=0,autosaveTimer=null,saveDebounce=null,saveInFlight=false,saveQueued=false,submitting=false;
function collectAnswers(){
 const answers={};if(!current)return answers;
 current.questions.forEach(q=>{
  const selected=[...document.querySelectorAll('input[type="radio"]')].find(x=>x.name===q.id&&x.checked);
  const area=document.querySelector("textarea[name="+CSS.escape(q.id)+"]");
  if(q.question_type==="matching"){
   const matches={};document.querySelectorAll('select[data-match-question]').forEach(select=>{if(select.dataset.matchQuestion===q.id)matches[select.dataset.matchLeft]=select.value});
   answers[q.id]=JSON.stringify(matches);
  }else answers[q.id]=selected?selected.value:(area?area.value:"");
 });return answers;
}
function showQuestion(index){
 if(!current)return;
 const total=current.questions.length;currentQuestionIndex=Math.max(0,Math.min(total-1,index));
 document.querySelectorAll(".question").forEach((el,i)=>{el.hidden=i!==currentQuestionIndex});
 $("previousQuestion").disabled=currentQuestionIndex===0;
 $("nextQuestion").disabled=currentQuestionIndex===total-1;
 $("questionNav").querySelectorAll("[data-q-index]").forEach((button,i)=>{
  const value=collectAnswers()[current.questions[i].id]||"";
  button.classList.toggle("answered",!!String(value).trim());
  button.classList.toggle("unanswered",!String(value).trim());
  if(i===currentQuestionIndex)button.setAttribute("aria-current","step");else button.removeAttribute("aria-current");
 });
 const answers=collectAnswers(),count=Object.values(answers).filter(v=>String(v).trim()).length;
 $("answerProgress").textContent=count+" of "+total+" answered";
}
function onAnswerChanged(){
 showQuestion(currentQuestionIndex);
 $("saveState").textContent="Unsaved changes — saving…";
 clearTimeout(saveDebounce);saveDebounce=setTimeout(()=>saveAnswers(),500);
}
async function saveAnswers(){
 if(!current||submitting)return;
 if(saveInFlight){saveQueued=true;return}
 saveInFlight=true;saveQueued=false;
 try{
  await api("/attempts/"+encodeURIComponent(current.attempt_id)+"/save",{method:"POST",body:JSON.stringify({answers:collectAnswers()})});
  $("saveState").textContent="All answers saved · "+new Date().toLocaleTimeString();
 }catch(e){
  $("saveState").textContent="Save failed: "+e.message+" — retrying automatically";
  $("examMessage").textContent="Keep this page open. Your active attempt can be resumed; do not assume unsaved answers are stored.";
 }finally{
  saveInFlight=false;
  if(saveQueued&&current&&!submitting)saveAnswers();
 }
}
function startAutosave(){
 clearInterval(autosaveTimer);clearTimeout(saveDebounce);
 autosaveTimer=setInterval(()=>saveAnswers(),10000);
}
function countdown(end){
 clearInterval(timer);
 const tick=()=>{
  const n=Math.max(0,end-Math.floor(Date.now()/1000));
  $("timer").textContent=String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  if(!n){clearInterval(timer);submit(true)}
 };
 tick();timer=setInterval(tick,1000);
}
$("answerForm").onsubmit=e=>{e.preventDefault();submit(false)};
async function submit(auto){
 if(!current||submitting)return;
 if(!auto&&!confirm("Submit now? You cannot change your answers afterwards."))return;
 submitting=true;clearInterval(autosaveTimer);clearTimeout(saveDebounce);
 $("examMessage").textContent=auto?"Time is up. Submitting saved answers…":"Submitting…";
 try{
  const answers=collectAnswers();
  await api("/attempts/"+encodeURIComponent(current.attempt_id)+"/save",{method:"POST",body:JSON.stringify({answers})}).catch(()=>null);
  const d=await api("/attempts/"+encodeURIComponent(current.attempt_id)+"/submit",{method:"POST",body:JSON.stringify({answers})});
  clearInterval(timer);current=null;submitting=false;
  const receipt=d.status==="submitted"?"Submitted. Written answers await teacher marking.":d.status==="graded_pending_release"?"Submitted and marked. Score will appear after school release.":"Submitted and marked. Score: "+d.score+" / "+d.max_score+" ("+(d.max_score>0?(100*d.score/d.max_score).toFixed(2):"0")+"%).";
  $("examMessage").textContent=receipt;alert(receipt);
  await dashboard();
 }catch(e){
  submitting=false;
  $("examMessage").textContent="Submission was not confirmed: "+e.message+". Your attempt remains available until its server deadline; retry submission now.";
  startAutosave();
 }
}
window.addEventListener("beforeunload",event=>{if(current){event.preventDefault();event.returnValue=""}});
window.addEventListener("online",()=>{if(current){$("saveState").textContent="Connection restored — saving answers…";saveAnswers()}});
window.addEventListener("offline",()=>{if(current){$("saveState").textContent="Offline — answers cannot reach the server until connection returns."}});
$("aiForm").onsubmit=async e=>{e.preventDefault();$("aiStatus").textContent="Thinking…";$("aiAnswer").classList.add("hidden");try{const d=await api("/ai/tutor",{method:"POST",body:JSON.stringify({prompt:$("aiPrompt").value,language})});$("aiAnswer").textContent=d.answer;$("aiAnswer").classList.remove("hidden");$("aiQuota").textContent="AI questions remaining today: "+d.remaining;$("aiStatus").textContent="Learning explanation generated. Check your textbook and teacher's guidance too."}catch(x){$("aiStatus").textContent=x.message}};
$("gradingRefresh").onclick=pendingGrading;
async function pendingGrading(){
 try{
  const d=await api("/admin/pending-grading");
  const box=$("gradingList");
  if(!d.results.length){box.textContent="No written answers are waiting for marking.";return}
  box.innerHTML=d.results.map(r=>'<section class="grade-card"><h4>'+esc(r.full_name)+' · '+esc(r.exam_title)+'</h4><p class="muted">'+esc(r.username)+' · Objective score '+r.objective_score+' / '+r.max_score+'</p><form data-grade="'+esc(r.attempt_id)+'">'+r.answers.map(a=>'<div class="grade-answer"><p><b>'+esc(a.prompt)+'</b></p><p>'+esc(a.answer||"(No answer)")+'</p><label>Mark (0–'+a.points+')<input type="number" min="0" max="'+a.points+'" step="0.5" name="'+esc(a.id)+'" required></label></div>').join("")+'<label>Teacher feedback (optional)<textarea name="feedback" rows="2" maxlength="1200"></textarea></label><button class="primary">Save final grade</button><p class="message"></p></form></section>').join("");
  box.querySelectorAll("form[data-grade]").forEach(f=>{
   f.onsubmit=async e=>{
    e.preventDefault();
    const attempt=d.results.find(r=>r.attempt_id===f.dataset.grade);
    if(!attempt)return;
    const fd=new FormData(f),marks={};
    attempt.answers.forEach(a=>{marks[a.id]=Number(fd.get(a.id))});
    try{
     const result=await api("/admin/attempts/"+encodeURIComponent(f.dataset.grade)+"/grade",{method:"POST",body:JSON.stringify({marks,feedback:fd.get("feedback")})});
     f.querySelector(".message").textContent="Graded: "+result.score+" / "+result.max_score;
     f.querySelector("button").disabled=true;
    }catch(x){f.querySelector(".message").textContent=x.message}
   };
  });
 }catch(e){$("gradingList").textContent=e.message}
}


/* K23 school administration enhancements */
let canManageSchoolUI=false;
const isSchoolAdmin=()=>me?.role==="admin"||canManageSchoolUI;
const isTeacher=()=>me?.role==="teacher";
const showAdminPanels=()=>{
 $("accountsManagementPanel")?.classList.toggle("hidden",!isSchoolAdmin());
 $("timetableAdminPanel")?.classList.toggle("hidden",!isSchoolAdmin());
 $("attendanceAdminPanel")?.classList.toggle("hidden",!(isSchoolAdmin()||isTeacher()));
 $("studentTimetablePanel")?.classList.toggle("hidden",false);
};
const parseCsvRows=text=>{
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i],next=text[i+1];if(quoted){if(ch==='"'&&next==='"'){cell+='"';i++}else if(ch==='"')quoted=false;else cell+=ch}else if(ch==='"')quoted=true;else if(ch===","){row.push(cell);cell=""}else if(ch==="\n"){row.push(cell.replace(/\r$/,""));if(row.some(v=>v.trim()))rows.push(row);row=[];cell=""}else cell+=ch}
 if(quoted)throw Error("CSV contains an unclosed quoted field");row.push(cell.replace(/\r$/,""));if(row.some(v=>v.trim()))rows.push(row);if(!rows.length)throw Error("CSV file is empty");
 const headers=rows.shift().map((x,i)=>(i===0?x.replace(/^\uFEFF/,""):x).trim().toLowerCase());
 if(new Set(headers).size!==headers.length||!["username","full_name","role","password"].every(x=>headers.includes(x)))throw Error("CSV headers must include unique username,full_name,role,password columns");
 return rows.map((r,i)=>{if(r.length!==headers.length)throw Error("CSV row "+(i+2)+" has "+r.length+" fields; expected "+headers.length);return Object.fromEntries(headers.map((h,j)=>[h,r[j].trim()]))});
};
async function parseXlsxRows(file){
 if(file.size>10*1024*1024)throw Error("XLSX file must be 10 MB or smaller.");
 if(typeof DecompressionStream!=="function")throw Error("This browser cannot securely read compressed Excel workbooks. Update your browser or use CSV.");
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer);
 const u16=p=>view.getUint16(p,true),u32=p=>view.getUint32(p,true);
 let eocd=-1;for(let p=Math.max(0,bytes.length-65557);p<=bytes.length-22;p++)if(u32(p)===0x06054b50)eocd=p;
 if(eocd<0)throw Error("Invalid XLSX archive: ZIP directory is missing.");
 const count=u16(eocd+10),centralSize=u32(eocd+12),centralStart=u32(eocd+16);
 if(count>2000||centralStart+centralSize>bytes.length)throw Error("XLSX archive has invalid or excessive entries.");
 const decoder=new TextDecoder(),entries=new Map();let pos=centralStart;
 for(let i=0;i<count;i++){
  if(u32(pos)!==0x02014b50)throw Error("Invalid XLSX ZIP directory.");
  const method=u16(pos+10),compressed=u32(pos+20),uncompressed=u32(pos+24),nameLen=u16(pos+28),extraLen=u16(pos+30),commentLen=u16(pos+32),local=u32(pos+42);
  const name=decoder.decode(bytes.slice(pos+46,pos+46+nameLen));if(uncompressed>20*1024*1024)throw Error("An XLSX component exceeds the 20 MB safety limit.");
  entries.set(name,{method,compressed,uncompressed,local});pos+=46+nameLen+extraLen+commentLen;
 }
 const readEntry=async name=>{
  const entry=entries.get(name);if(!entry)throw Error("XLSX workbook is missing "+name+".");
  const p=entry.local;if(u32(p)!==0x04034b50)throw Error("Invalid XLSX file component.");
  const start=p+30+u16(p+26)+u16(p+28),raw=bytes.slice(start,start+entry.compressed);let result;
  if(entry.method===0)result=raw;else if(entry.method===8){const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));result=new Uint8Array(await new Response(stream).arrayBuffer())}else throw Error("Unsupported XLSX compression method.");
  if(result.length!==entry.uncompressed)throw Error("XLSX component size check failed.");
  return decoder.decode(result);
 };
 const xml=name=>{const doc=new DOMParser().parseFromString(name,"application/xml");if(doc.querySelector("parsererror"))throw Error("XLSX contains invalid XML.");return doc};
 const workbook=xml(await readEntry("xl/workbook.xml")),rels=xml(await readEntry("xl/_rels/workbook.xml.rels"));
 const sheet=workbook.getElementsByTagNameNS("*","sheet")[0];if(!sheet)throw Error("XLSX workbook has no worksheets.");
 const relId=sheet.getAttribute("r:id"),rel=[...rels.getElementsByTagNameNS("*","Relationship")].find(x=>x.getAttribute("Id")===relId);
 if(!rel)throw Error("XLSX worksheet relationship is invalid.");
 let sheetPath=rel.getAttribute("Target");sheetPath=sheetPath.startsWith("/")?sheetPath.slice(1):"xl/"+sheetPath.replace(/^\.\//,"");
 const shared=entries.has("xl/sharedStrings.xml")?xml(await readEntry("xl/sharedStrings.xml")):null;
 const strings=shared?[...shared.getElementsByTagNameNS("*","si")].map(si=>[...si.getElementsByTagNameNS("*","t")].map(t=>t.textContent).join("")):[];
 const sheetXml=xml(await readEntry(sheetPath)),data=[...sheetXml.getElementsByTagNameNS("*","row")].map(row=>{
  const cells=[];for(const cell of row.getElementsByTagNameNS("*","c")){
   const ref=cell.getAttribute("r")||"",letters=ref.match(/^[A-Z]+/i)?.[0]||"";let col=0;for(const ch of letters.toUpperCase())col=col*26+ch.charCodeAt(0)-64;col--;
   const type=cell.getAttribute("t"),v=cell.getElementsByTagNameNS("*","v")[0]?.textContent??"";
   const inline=[...cell.getElementsByTagNameNS("*","t")].map(t=>t.textContent).join("");
   const value=type==="s"?(strings[Number(v)]??""):type==="inlineStr"?inline:type==="b"?(v==="1"?"TRUE":"FALSE"):v;
   if(col>=0)cells[col]=value;
  }return cells.map(x=>String(x??"").trim());
 });
 while(data.length&&!data[data.length-1].some(x=>x))data.pop();
 if(!data.length)throw Error("The first worksheet is empty.");
 const headers=data.shift().map(x=>x.trim().toLowerCase());
 if(new Set(headers).size!==headers.length||!["username","full_name","role","password"].every(x=>headers.includes(x)))throw Error("Excel first-sheet headers must include unique username,full_name,role,password columns.");
 return data.filter(row=>row.some(x=>x)).map((row,i)=>{if(row.length>headers.length&&row.slice(headers.length).some(x=>x))throw Error("Excel row "+(i+2)+" contains unexpected extra columns.");return Object.fromEntries(headers.map((h,j)=>[h,String(row[j]??"").trim()]))});
}
async function loadAccounts(){
 if(!isSchoolAdmin())return;
 try{const q=new URLSearchParams();if($("accountRoleFilter").value)q.set("role",$("accountRoleFilter").value);if($("accountActiveFilter").value!=="")q.set("active",$("accountActiveFilter").value);const d=await api("/admin/users?"+q);
 $("accountsList").innerHTML=d.users.length?'<table><thead><tr><th>Name / ID</th><th>Role</th><th>Grade / Section</th><th>Status</th><th>Actions</th></tr></thead><tbody>'+d.users.map(x=>'<tr><td>'+esc(x.full_name)+'<small>'+esc(x.username)+'</small></td><td>'+esc(x.role)+'</td><td>'+esc(x.grade||"—")+' / '+esc(x.section||"—")+'</td><td>'+(x.active?"Active":"Inactive")+'</td><td><button class="ghost" data-editaccount="'+esc(x.id)+'">Edit</button> <button class="ghost" data-toggleaccount="'+esc(x.id)+'" data-active="'+(x.active?1:0)+'">'+(x.active?"Deactivate":"Activate")+'</button></td></tr>').join("")+'</tbody></table>':"<p>No accounts found.</p>";
 $("accountsList").querySelectorAll("[data-editaccount]").forEach(b=>b.onclick=async()=>{const x=d.users.find(y=>y.id===b.dataset.editaccount);const full_name=prompt("Full name",x.full_name);if(full_name===null)return;const username=prompt("Username / student ID",x.username);if(username===null)return;const email=prompt("Email (optional)",x.email||"");if(email===null)return;const grade=prompt("Grade (students)",x.grade||"");if(grade===null)return;const section=prompt("Section",x.section||"");if(section===null)return;const password=prompt("New password (leave blank to keep current; minimum 12 characters)","");if(password===null)return;try{await api("/admin/users/"+encodeURIComponent(x.id),{method:"PATCH",body:JSON.stringify({full_name,username,email,grade,section,...(password?{password}:{})})});$("accountsImportMsg").textContent="Account updated.";await loadAccounts()}catch(e){alert(e.message)}});
 $("accountsList").querySelectorAll("[data-toggleaccount]").forEach(b=>b.onclick=async()=>{const activate=b.dataset.active==="1"?"deactivate":"activate";if(!confirm((activate==="deactivate"?"Deactivate and revoke sessions for ":"Activate ")+b.closest("tr").querySelector("td").textContent+"?"))return;try{await api("/admin/users/"+encodeURIComponent(b.dataset.toggleaccount)+"/"+activate,{method:"POST",body:"{}"});await loadAccounts()}catch(e){alert(e.message)}});
 }catch(e){$("accountsList").textContent=e.message}
}
$("accountsLoad").onclick=loadAccounts;
$("accountsImport").onclick=async()=>{
 if(!isSchoolAdmin())return;
 const file=$("accountsCsv").files?.[0];if(!file){$("accountsImportMsg").textContent="Choose a CSV or Excel (.xlsx) file first.";return}
 try{const rows=/\.xlsx$/i.test(file.name)?await parseXlsxRows(file):/\.csv$/i.test(file.name)?parseCsvRows(await file.text()):(()=>{throw Error("Choose a .csv or .xlsx file.")})();const usernames=new Set(),emails=new Set();for(let i=0;i<rows.length;i++){const r=rows[i],u=String(r.username||"").trim().toLowerCase(),e=String(r.email||"").trim().toLowerCase();if(!u||!r.full_name||!["student","teacher"].includes(r.role)||String(r.password||"").length<12||String(r.password||"").length>256)throw Error("CSV row "+(i+2)+" has missing or invalid required fields.");if(usernames.has(u)||(e&&emails.has(e)))throw Error("CSV contains a duplicate username or email at row "+(i+2)+". No accounts were imported.");usernames.add(u);if(e)emails.add(e)}if(!confirm("Import "+rows.length+" accounts? Each batch is validated before its accounts are created. This action creates accounts and cannot be automatically undone."))return;
 let count=0;for(let i=0;i<rows.length;i+=25){const d=await api("/admin/users/import",{method:"POST",body:JSON.stringify({records:rows.slice(i,i+25)})});count+=d.imported}
 $("accountsImportMsg").textContent="Successfully imported "+count+" accounts."; $("accountsCsv").value="";await loadAccounts();
 }catch(e){$("accountsImportMsg").textContent=e.message+" No later batches were attempted."}
};
const timetableForm=$("timetableForm");
timetableForm.onsubmit=async e=>{
 e.preventDefault();if(!isSchoolAdmin())return;const b=Object.fromEntries(new FormData(e.currentTarget)),id=b.id;delete b.id;b.weekday=Number(b.weekday);
 try{await api(id?"/admin/timetable/"+encodeURIComponent(id):"/admin/timetable",{method:id?"PATCH":"POST",body:JSON.stringify(b)});$("timetableMsg").textContent=id?"Timetable entry updated.":"Timetable entry created.";e.currentTarget.reset();e.currentTarget.elements.id.value="";await loadTimetable()}catch(x){$("timetableMsg").textContent=x.message}
};
$("timetableCancelEdit").onclick=()=>{timetableForm.reset();timetableForm.elements.id.value=""};
async function loadMyTimetable(){
 try{const date=$("studentTimetableDate").value||new Date().toISOString().slice(0,10),d=await api("/timetable/me?date="+encodeURIComponent(date)),day=["","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
 $("studentTimetableList").innerHTML=d.events.length?'<table><thead><tr><th>Time</th><th>Lesson</th><th>Subject</th><th>Teacher / Room</th></tr></thead><tbody>'+d.events.map(x=>'<tr><td>'+esc(x.starts_at)+'–'+esc(x.ends_at)+'</td><td>'+esc(x.title)+'</td><td>'+esc(x.subject)+'</td><td>'+esc(x.teacher_name||"—")+' / '+esc(x.room||"—")+'</td></tr>').join("")+'</tbody></table>':"<p>No lessons scheduled for "+esc(date)+".</p>";
 }catch(e){$("studentTimetableList").textContent=e.message}
}
$("studentTimetableLoad").onclick=loadMyTimetable;
async function loadTimetable(){
 try{const q=new URLSearchParams();if($("timetableDate").value)q.set("date",$("timetableDate").value);if($("timetableGrade").value.trim())q.set("grade",$("timetableGrade").value.trim());if($("timetableSection").value.trim())q.set("section",$("timetableSection").value.trim());const d=await api((isSchoolAdmin()?"/admin/timetable":"/timetable/me")+"?"+(isSchoolAdmin()?q:new URLSearchParams({date:$("timetableDate").value||new Date().toISOString().slice(0,10)})));
 const day=["","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
 $("timetableList").innerHTML=d.events.length?'<table><thead><tr><th>Day / Time</th><th>Class</th><th>Subject</th><th>Teacher / Room</th><th>Actions</th></tr></thead><tbody>'+d.events.map(x=>'<tr><td>'+day[x.weekday]+'<br>'+esc(x.starts_at)+'–'+esc(x.ends_at)+'</td><td>'+esc(x.grade)+' / '+esc(x.section||"All")+'</td><td>'+esc(x.title)+' · '+esc(x.subject)+'</td><td>'+esc(x.teacher_name||"—")+' / '+esc(x.room||"—")+'</td><td>'+(isSchoolAdmin()?'<button class="ghost" data-edittimetable="'+esc(x.id)+'">Edit</button> <button class="ghost" data-deltimetable="'+esc(x.id)+'">Cancel</button>':"—")+'</td></tr>').join("")+'</tbody></table>':"<p>No timetable entries for this filter.</p>";
 $("timetableList").querySelectorAll("[data-edittimetable]").forEach(b=>b.onclick=()=>{const x=d.events.find(y=>y.id===b.dataset.edittimetable);for(const [k,v] of Object.entries(x))if(timetableForm.elements[k])timetableForm.elements[k].value=v??"";timetableForm.scrollIntoView({behavior:"smooth",block:"center"})});
 $("timetableList").querySelectorAll("[data-deltimetable]").forEach(b=>b.onclick=async()=>{if(!confirm("Cancel this timetable entry?"))return;try{await api("/admin/timetable/"+encodeURIComponent(b.dataset.deltimetable),{method:"DELETE"});await loadTimetable()}catch(e){alert(e.message)}});
 }catch(e){$("timetableList").textContent=e.message}
}
$("timetableLoad").onclick=loadTimetable;
$("timetablePrint").onclick=()=>printSchoolReport("timetable");
const rosterState=[];
$("attendanceRosterLoad").onclick=async()=>{
 const f=Object.fromEntries(new FormData($("attendanceForm")));if(!f.attendance_date||!f.grade){$("attendanceMsg").textContent="Enter date and grade first.";return}
 try{const q=new URLSearchParams({grade:f.grade,section:f.section||"",active:"1",date:f.attendance_date});const [d,existing]=await Promise.all([api("/admin/students?"+q),api("/admin/attendance?"+new URLSearchParams({date:f.attendance_date,grade:f.grade,section:f.section||""}))]);
 rosterState.splice(0,rosterState.length,...d.students);
 const saved=new Map(existing.records.map(x=>[x.student_id,x.status]));
 $("attendanceRoster").innerHTML=d.students.length?d.students.map(s=>'<div class="attendance-row"><label>'+esc(s.full_name)+' · '+esc(s.username)+'<select data-attstudent="'+esc(s.id)+'"><option value="" '+(!saved.has(s.id)?"selected":"")+'>Select status</option><option value="present" '+(saved.get(s.id)==="present"?"selected":"")+'>Present</option><option value="absent" '+(saved.get(s.id)==="absent"?"selected":"")+'>Absent</option><option value="late" '+(saved.get(s.id)==="late"?"selected":"")+'>Late</option><option value="excused" '+(saved.get(s.id)==="excused"?"selected":"")+'>Excused</option></select></label></div>').join(""):"<p>No active students found in this class.</p>";
 }catch(e){$("attendanceRoster").textContent=e.message}
};
$("attendanceForm").onsubmit=async e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget)),records=[...$("attendanceRoster").querySelectorAll("[data-attstudent]")].map(s=>({student_id:s.dataset.attstudent,status:s.value}));
 if(!records.length){$("attendanceMsg").textContent="Load the class roster before saving attendance.";return}
 if(records.some(x=>!x.status)){$("attendanceMsg").textContent="Select a status for every student before saving attendance.";return}
 try{const d=await api("/admin/attendance",{method:"POST",body:JSON.stringify({attendance_date:f.attendance_date,grade:f.grade,section:f.section||"",records})});$("attendanceMsg").textContent="Saved attendance for "+d.saved+" students.";await loadAttendanceReport()}catch(x){$("attendanceMsg").textContent=x.message}
};
async function loadAttendanceReport(){
 try{const q=new URLSearchParams();if($("attendanceReportDate").value)q.set("date",$("attendanceReportDate").value);else if($("attendanceReportMonth").value)q.set("month",$("attendanceReportMonth").value);if($("attendanceReportGrade").value.trim())q.set("grade",$("attendanceReportGrade").value.trim());if($("attendanceReportSection").value.trim())q.set("section",$("attendanceReportSection").value.trim());
 const d=await api("/admin/attendance?"+q);$("attendanceReport").innerHTML='<p><b>Records: '+d.summary.total+'</b> · Present: '+d.summary.present+' · Absent: '+d.summary.absent+' · Late: '+d.summary.late+' · Excused: '+d.summary.excused+'</p><h4>Attendance by student</h4><table><thead><tr><th>Student</th><th>Class</th><th>Days recorded</th><th>Present</th><th>Absent</th><th>Late</th><th>Excused</th><th>Attendance %</th></tr></thead><tbody>'+(d.by_student||[]).map(x=>'<tr><td>'+esc(x.full_name)+' · '+esc(x.username)+'</td><td>'+esc(x.grade)+' / '+esc(x.section)+'</td><td>'+x.total+'</td><td>'+x.present+'</td><td>'+x.absent+'</td><td>'+x.late+'</td><td>'+x.excused+'</td><td>'+x.attendance_percent+'%</td></tr>').join("")+'</tbody></table><h4>Attendance register details</h4><table><thead><tr><th>Date</th><th>Student</th><th>Class</th><th>Status</th><th>Recorded by</th></tr></thead><tbody>'+d.records.map(x=>'<tr><td>'+esc(x.attendance_date)+'</td><td>'+esc(x.full_name)+' · '+esc(x.username)+'</td><td>'+esc(x.grade)+' / '+esc(x.section)+'</td><td>'+esc(x.status)+'</td><td>'+esc(x.recorded_by_name)+'</td></tr>').join("")+'</tbody></table>';
 const params=q.toString();$("attendanceCsv").href="/api/admin/attendance.csv"+(params?"?"+params:"");
 }catch(e){$("attendanceReport").textContent=e.message}
}
function printSchoolReport(kind){document.body.classList.remove("print-attendance","print-timetable");document.body.classList.add(kind==="attendance"?"print-attendance":"print-timetable");window.print()}
window.addEventListener("afterprint",()=>document.body.classList.remove("print-attendance","print-timetable"));
$("attendanceReportLoad").onclick=loadAttendanceReport;$("attendancePrint").onclick=()=>printSchoolReport("attendance");
$("attendancePdf").onclick=async()=>{try{const q=new URLSearchParams();if($("attendanceReportDate").value)q.set("date",$("attendanceReportDate").value);else if($("attendanceReportMonth").value)q.set("month",$("attendanceReportMonth").value);if($("attendanceReportGrade").value.trim())q.set("grade",$("attendanceReportGrade").value.trim());if($("attendanceReportSection").value.trim())q.set("section",$("attendanceReportSection").value.trim());const d=await api("/admin/attendance?"+q);const rows=d.records.map(x=>[x.attendance_date,x.username,x.full_name,x.grade,x.section,x.status,x.note,x.recorded_by_name]);await downloadTablePdf("k23-attendance-report.pdf","School attendance report",["Date","Student ID","Student name","Grade","Section","Status","Note","Recorded by"],rows,["Records: "+d.summary.total+" · Present: "+d.summary.present+" · Absent: "+d.summary.absent+" · Late: "+d.summary.late+" · Excused: "+d.summary.excused,...(d.by_student||[]).slice(0,3).map(x=>x.full_name+": "+x.attendance_percent+"% attendance")]);}catch(e){$("attendanceReport").textContent=e.message}}
$("gradebookPdf").onclick=async()=>{try{const q=new URLSearchParams();if($("gradebookGrade").value.trim())q.set("grade",$("gradebookGrade").value.trim());if($("gradebookSection").value.trim())q.set("section",$("gradebookSection").value.trim());const d=await api("/admin/gradebook?"+q);await downloadTablePdf("k23-gradebook.pdf","Student examination gradebook",["Student ID","Student name","Grade","Section","Exam","Subject","Status","Score","Max score","Percent","Pass %","Outcome"],d.records.map(x=>[x.username,x.full_name,x.grade,x.section,x.exam_title,x.subject,x.status,x.score,x.max_score,x.percentage,x.pass_mark_percent,x.outcome||"Pending"]),["Students: "+d.summary.students+" · Graded: "+d.summary.graded+" · Pending: "+d.summary.pending]);}catch(e){$("gradebookList").textContent=e.message}};
$("accountsPdf").onclick=async()=>{try{const q=new URLSearchParams();if($("accountRoleFilter").value)q.set("role",$("accountRoleFilter").value);if($("accountActiveFilter").value!=="")q.set("active",$("accountActiveFilter").value);const d=await api("/admin/users?"+q);await downloadTablePdf("k23-accounts.pdf","School account directory",["Username","Full name","Email","Role","Grade","Section","Status"],d.users.map(x=>[x.username,x.full_name,x.email,x.role,x.grade,x.section,x.active?"Active":"Inactive"]));}catch(e){$("accountsList").textContent=e.message}};
$("attendanceXlsx").onclick=async()=>{try{const q=new URLSearchParams();if($("attendanceReportDate").value)q.set("date",$("attendanceReportDate").value);else if($("attendanceReportMonth").value)q.set("month",$("attendanceReportMonth").value);if($("attendanceReportGrade").value.trim())q.set("grade",$("attendanceReportGrade").value.trim());if($("attendanceReportSection").value.trim())q.set("section",$("attendanceReportSection").value.trim());const d=await api("/admin/attendance?"+q);downloadXlsx("k23-attendance-report.xlsx","Attendance",[["Date","Student ID","Student name","Grade","Section","Status","Note","Recorded by"],...d.records.map(x=>[x.attendance_date,x.username,x.full_name,x.grade,x.section,x.status,x.note,x.recorded_by_name]),[],["Student","Student ID","Grade","Section","Days recorded","Present","Absent","Late","Excused","Attendance %"],...(d.by_student||[]).map(x=>[x.full_name,x.username,x.grade,x.section,x.total,x.present,x.absent,x.late,x.excused,x.attendance_percent])]);}catch(e){$("attendanceReport").textContent=e.message}};
$("accountsXlsx").onclick=async()=>{try{const q=new URLSearchParams();if($("accountRoleFilter").value)q.set("role",$("accountRoleFilter").value);if($("accountActiveFilter").value!=="")q.set("active",$("accountActiveFilter").value);const d=await api("/admin/users?"+q);downloadXlsx("k23-accounts.xlsx","Accounts",[["Username","Full name","Email","Role","Grade","Section","Active","Created at"],...d.users.map(x=>[x.username,x.full_name,x.email,x.role,x.grade,x.section,x.active?"Yes":"No",x.created_at])]);}catch(e){$("accountsList").textContent=e.message}};
$("accountsManagementPanel")?.classList.add("hidden");
const baseDashboard=dashboard;
dashboard=async function(){await baseDashboard();showAdminPanels();if(isSchoolAdmin()){loadAccounts();loadTimetable()}if(isTeacher())loadTimetable();if($("studentTimetableDate")&&!$("studentTimetableDate").value)$("studentTimetableDate").value=new Date().toISOString().slice(0,10);await loadMyTimetable()};

(async()=>{try{me=(await api("/auth/me")).user;await dashboard()}catch{view("loginView")}})();
const operationsPanel=$("operationsPanel");
if(operationsPanel){
 $("roleForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));if(b.scope_type==="school")b.scope_id=null;try{await api("/admin/role-assignments",{method:"POST",body:JSON.stringify(b)});$("roleMsg").textContent="Operational role assigned.";e.currentTarget.reset();await loadRoleAssignments()}catch(x){$("roleMsg").textContent=x.message}};
 $("rolesRefresh").onclick=loadRoleAssignments;
 $("auditRefresh").onclick=async()=>{try{const d=await api("/admin/audit-logs");$("auditList").innerHTML=d.logs.length?'<table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead><tbody>'+d.logs.map(x=>'<tr><td>'+esc(x.created_at)+'</td><td>'+esc(x.actor_name||"System")+' ('+esc(x.actor_username||"—")+')</td><td>'+esc(x.action)+'</td><td>'+esc(x.target_id||"—")+'</td></tr>').join("")+'</tbody></table>':"<p class='muted'>No audit events.</p>"}catch(x){$("auditList").textContent=x.message}};
 $("accountStatusForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));try{await api("/admin/users/"+encodeURIComponent(b.user_id)+"/"+b.action,{method:"POST",body:"{}"});$("accountStatusMsg").textContent="Account status updated; active sessions were revoked on deactivation."}catch(x){$("accountStatusMsg").textContent=x.message}};
}
$("venueForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));b.capacity=Number(b.capacity);try{const d=await api("/admin/venues",{method:"POST",body:JSON.stringify(b)});$("venueMsg").textContent="Venue created: "+d.id;e.currentTarget.reset();await loadVenues()}catch(x){$("venueMsg").textContent=x.message}};
async function loadVenues(){try{const d=await api("/admin/venues");$("venueSelect").innerHTML='<option value="">No venue / online</option>'+d.venues.filter(v=>v.active).map(v=>'<option value="'+esc(v.id)+'">'+esc(v.name)+' · capacity '+v.capacity+'</option>').join("")}catch(x){$("venueMsg").textContent=x.message}}
$("sessionForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));const id=b.exam_id;delete b.exam_id;b.starts_at=Math.floor(new Date(b.starts_at).getTime()/1000);b.ends_at=Math.floor(new Date(b.ends_at).getTime()/1000);b.capacity=b.capacity?Number(b.capacity):null;if(!Number.isFinite(b.starts_at)||!Number.isFinite(b.ends_at)||b.ends_at<=b.starts_at){$("sessionMsg").textContent="Choose a valid end time after the start time.";return}try{const d=await api("/admin/exams/"+encodeURIComponent(id)+"/sessions",{method:"POST",body:JSON.stringify(b)});$("sessionMsg").textContent="Session scheduled: "+d.id;e.currentTarget.reset();$("sessionsExamId").value=id;await loadExamSessions()}catch(x){$("sessionMsg").textContent=x.message}};
async function loadExamSessions(){const id=$("sessionsExamId").value.trim();if(!id){$("sessionsList").textContent="Enter an examination ID.";return}try{const d=await api("/admin/exams/"+encodeURIComponent(id)+"/sessions");$("sessionsList").textContent=d.sessions.length?d.sessions.map(s=>s.session_name+" | "+new Date(s.starts_at*1000).toLocaleString()+" – "+new Date(s.ends_at*1000).toLocaleString()+" | "+(s.venue_name||"Online")+" | capacity "+(s.capacity??s.venue_capacity??"—")+" | "+s.status).join("\n"):"No sessions scheduled."}catch(e){$("sessionsList").textContent=e.message}} $("sessionsLoad").onclick=loadExamSessions;
$("registrationLoad").onclick=async()=>{const id=$("registrationExamId").value.trim();if(!id){$("registrationList").textContent="Enter an exam ID.";return}try{const d=await api("/admin/exams/"+encodeURIComponent(id)+"/registrations");$("registrationList").innerHTML=d.registrations.length?'<table><thead><tr><th>Candidate</th><th>Grade / Section</th><th>Session</th><th>Venue</th><th>Status</th></tr></thead><tbody>'+d.registrations.map(r=>'<tr><td>'+esc(r.full_name)+' ('+esc(r.username)+')</td><td>'+esc(r.grade)+' / '+esc(r.section||"—")+'</td><td>'+esc(r.session_name||"—")+'</td><td>'+esc(r.venue_name||"Online")+'</td><td>'+esc(r.status)+'</td></tr>').join("")+'</tbody></table>':"<p>No registrations.</p>"}catch(x){$("registrationList").textContent=x.message}};
$("appealForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));const id=b.attempt_id;delete b.attempt_id;try{await api("/attempts/"+encodeURIComponent(id)+"/appeal",{method:"POST",body:JSON.stringify(b)});$("appealMsg").textContent="Appeal submitted. Keep your reference.";e.currentTarget.reset()}catch(x){$("appealMsg").textContent=x.message}};
async function loadOperationalExams(){
 const select=$("opsExamSelect");if(!select)return;
 try{const d=await api("/proctor/exams");select.innerHTML='<option value="">Choose examination</option>'+d.exams.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.title)+' · Grade '+esc(e.grade)+' · '+esc(e.status)+'</option>').join("")}
 catch(e){$("opsCandidates").textContent=e.message}
}
$("opsRefreshExams").onclick=loadOperationalExams;
async function loadSiteReadiness(){
 const exam=$("opsExamSelect").value,msg=$("siteReadinessStatus");if(!exam){msg.textContent="Choose an examination first.";return}
 msg.textContent="Loading exam-site readiness…";
 try{const d=await api("/proctor/exams/"+encodeURIComponent(exam)+"/site-readiness");$("siteReadinessRoom").value=d.room_name||"";$("siteReadinessNotes").value=d.notes||"";document.querySelectorAll("[data-readiness]").forEach(x=>x.checked=d.checklist?.[x.dataset.readiness]===true);msg.textContent="Saved status: "+d.status+" · "+Object.values(d.checklist||{}).filter(Boolean).length+"/8 checks complete."}
 catch(e){msg.textContent=e.message}
}
async function saveSiteReadiness(){
 const exam=$("opsExamSelect").value,msg=$("siteReadinessStatus");if(!exam){msg.textContent="Choose an examination first.";return}
 const checklist={};document.querySelectorAll("[data-readiness]").forEach(x=>checklist[x.dataset.readiness]=x.checked);
 const body={room_name:$("siteReadinessRoom").value,notes:$("siteReadinessNotes").value,checklist};
 msg.textContent="Saving readiness evidence…";
 try{const d=await api("/proctor/exams/"+encodeURIComponent(exam)+"/site-readiness",{method:"POST",body:JSON.stringify(body)});msg.textContent="Readiness "+d.status+" · "+d.completed+"/"+d.total+" checks complete. Recorded by your signed-in account.";await refreshSessionControl()}
 catch(e){msg.textContent=e.message}
}
$("siteReadinessLoad").onclick=loadSiteReadiness;
$("siteReadinessSave").onclick=saveSiteReadiness;
async function refreshSessionControl(){const id=$("opsExamSelect").value;if(!id){$("opsSessionStatus").textContent="Choose an examination first.";return}try{const d=await api("/proctor/exams/"+encodeURIComponent(id)+"/session-control");$("opsSessionStatus").textContent="Session: "+d.status+(d.note?" · "+d.note:"")}catch(e){$("opsSessionStatus").textContent=e.message}}
async function setSessionControl(action){const id=$("opsExamSelect").value;if(!id){$("opsSessionStatus").textContent="Choose an examination first.";return}try{const d=await api("/proctor/exams/"+encodeURIComponent(id)+"/session-control",{method:"POST",body:JSON.stringify({action})});$("opsSessionStatus").textContent="Session: "+d.status}catch(e){$("opsSessionStatus").textContent=e.message}}
$("opsUnlockSession").onclick=()=>setSessionControl("unlock");$("opsPauseSession").onclick=()=>setSessionControl("pause");$("opsLockSession").onclick=()=>setSessionControl("lock");$("opsCloseSession").onclick=()=>setSessionControl("close");$("opsExamSelect").addEventListener("change",refreshSessionControl);
$("opsLoadCandidates").onclick=async()=>{
 const id=$("opsExamSelect").value;if(!id){$("opsCandidates").textContent="Choose an examination first.";return}
 try{const d=await api("/proctor/exams/"+encodeURIComponent(id)+"/candidates");$("opsCandidates").innerHTML=d.candidates.length?'<table><thead><tr><th>Candidate</th><th>Section</th><th>Attendance</th><th>Attempt</th><th>Check-in</th></tr></thead><tbody>'+d.candidates.map(c=>'<tr><td>'+esc(c.full_name)+'<small>'+esc(c.username)+'</small></td><td>'+esc(c.section||"—")+'</td><td>'+esc(c.attendance_status)+'</td><td>'+esc(c.attempt_status)+'</td><td><select data-check="'+esc(c.student_id)+'"><option value="present">Present</option><option value="absent">Absent</option><option value="identity_checked">Identity checked</option></select><button class="ghost" data-savecheck="'+esc(c.student_id)+'">Save</button></td></tr>').join("")+'</tbody></table>':"<p>No candidates in assigned scope.</p>";
 $("opsCandidates").querySelectorAll("[data-savecheck]").forEach(b=>b.onclick=async()=>{const st=$("opsCandidates").querySelector('[data-check="'+CSS.escape(b.dataset.savecheck)+'"]').value;try{const result=await api("/proctor/exams/"+encodeURIComponent(id)+"/check-in",{method:"POST",body:JSON.stringify({student_id:b.dataset.savecheck,status:st})});if(result.temporary_code){$("opsAccessCodeStatus").textContent="One-time candidate code: "+result.temporary_code+" · valid for 15 minutes. Give it only to the verified candidate."; }await $("opsLoadCandidates").click()}catch(e){alert(e.message)}});
 }catch(e){$("opsCandidates").textContent=e.message}
};
$("opsIncidentForm").onsubmit=async e=>{e.preventDefault();const exam=$("opsExamSelect").value;if(!exam){$("opsIncidentMsg").textContent="Choose an examination first.";return}const b=Object.fromEntries(new FormData(e.currentTarget));try{await api("/proctor/exams/"+encodeURIComponent(exam)+"/incidents",{method:"POST",body:JSON.stringify(b)});$("opsIncidentMsg").textContent="Incident recorded.";e.currentTarget.reset();await loadOperationalIncidents()}catch(x){$("opsIncidentMsg").textContent=x.message}};
async function loadOperationalIncidents(){try{const d=await api("/proctor/incidents");$("opsIncidents").innerHTML=d.incidents.length?'<table><thead><tr><th>Exam</th><th>Type</th><th>Severity</th><th>Status</th><th>Action</th></tr></thead><tbody>'+d.incidents.map(i=>'<tr><td>'+esc(i.exam_title)+'</td><td>'+esc(i.incident_type)+'</td><td>'+esc(i.severity)+'</td><td>'+esc(i.status)+'</td><td><select data-status="'+esc(i.id)+'"><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option></select><button class="ghost" data-saveincident="'+esc(i.id)+'">Update</button></td></tr>').join("")+'</tbody></table>':"<p>No incidents recorded.</p>";$("opsIncidents").querySelectorAll("[data-saveincident]").forEach(b=>b.onclick=async()=>{const status=$("opsIncidents").querySelector('[data-status="'+CSS.escape(b.dataset.saveincident)+'"]').value;try{await api("/proctor/incidents/"+encodeURIComponent(b.dataset.saveincident)+"/status",{method:"POST",body:JSON.stringify({status})});await loadOperationalIncidents()}catch(e){alert(e.message)}})}catch(e){$("opsIncidents").textContent=e.message}}
$("opsRefreshIncidents").onclick=loadOperationalIncidents;
$("opsTechRefresh").onclick=async()=>{try{const d=await api("/tech/status");$("opsTechStatus").textContent="Service: "+d.status+" · Database: "+d.database+" · "+new Date(d.checked_at*1000).toLocaleString()}catch(e){$("opsTechStatus").textContent=e.message}};
async function loadRoleAssignments(){try{const d=await api("/admin/role-assignments");$("roleList").innerHTML=d.assignments.length?'<table><thead><tr><th>Staff</th><th>Role</th><th>Scope</th><th>Status</th><th></th></tr></thead><tbody>'+d.assignments.map(x=>'<tr><td>'+esc(x.full_name)+' ('+esc(x.username)+')</td><td>'+esc(x.role_code)+'</td><td>'+esc(x.scope_type)+(x.scope_id?": "+esc(x.scope_id):"")+'</td><td>'+(x.active?"Active":"Revoked")+'</td><td>'+(x.active?'<button class="ghost" data-revoke="'+esc(x.id)+'">Revoke</button>':"—")+'</td></tr>').join("")+'</tbody></table>':"<p class='muted'>No operational role assignments yet.</p>";$("roleList").querySelectorAll("[data-revoke]").forEach(b=>b.onclick=async()=>{if(!confirm("Revoke this operational role?"))return;try{await api("/admin/role-assignments/"+encodeURIComponent(b.dataset.revoke),{method:"DELETE"});await loadRoleAssignments()}catch(x){alert(x.message)}})}catch(x){$("roleList").textContent=x.message}}

async function loadAdmissionApplications(){try{const s=$("admissionStatusFilter").value,d=await api("/admin/admissions"+(s?"?status="+encodeURIComponent(s):""));$("admissionList").innerHTML=d.applications.length?'<table><thead><tr><th>Applicant</th><th>Grade / stream</th><th>Guardian</th><th>Status</th><th>Decision</th></tr></thead><tbody>'+d.applications.map(a=>'<tr><td>'+esc(a.applicant_name)+'<small>'+esc(a.application_no)+' · '+esc(a.applicant_phone)+'</small></td><td>'+esc(a.applied_grade)+' · '+esc(a.stream)+'</td><td>'+esc(a.guardian_name)+'<small>'+esc(a.guardian_phone)+'</small></td><td>'+esc(a.status)+'</td><td><select data-admission-status="'+esc(a.id)+'"><option value="under_review">Under review</option><option value="documents_required">Documents required</option><option value="eligible">Eligible</option><option value="waitlisted">Waitlisted</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option></select><input data-admission-note="'+esc(a.id)+'" placeholder="Reviewer note"><button class="ghost" data-admission-save="'+esc(a.id)+'">Save</button></td></tr>').join("")+'</tbody></table>':"<p>No applications.</p>";$("admissionList").querySelectorAll("[data-admission-save]").forEach(b=>b.onclick=async()=>{const id=b.dataset.admissionSave,status=$("admissionList").querySelector('[data-admission-status="'+CSS.escape(id)+'"]').value,note=$("admissionList").querySelector('[data-admission-note="'+CSS.escape(id)+'"]').value;try{await api("/admin/admissions/"+encodeURIComponent(id)+"/review",{method:"POST",body:JSON.stringify({status,note})});$("admissionMsg").textContent="Admission decision saved.";await loadAdmissionApplications()}catch(e){$("admissionMsg").textContent=e.message}})}catch(e){$("admissionList").textContent=e.message}}
$("admissionLoad").onclick=loadAdmissionApplications;
$("announcementForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));try{await api("/admin/announcements",{method:"POST",body:JSON.stringify(b)});$("announcementMsg").textContent="Announcement saved.";e.currentTarget.reset()}catch(x){$("announcementMsg").textContent=x.message}};
$("announcementLoad").onclick=async()=>{try{const d=await api("/admin/announcements");$("announcementList").textContent=d.announcements.map(a=>a.title_en+" · "+a.status+" · "+a.category).join("\n")||"No announcements."}catch(e){$("announcementList").textContent=e.message}};
$("schoolEventForm").onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));b.starts_at=Math.floor(new Date(b.starts_at).getTime()/1000);b.ends_at=Math.floor(new Date(b.ends_at).getTime()/1000);try{await api("/admin/events",{method:"POST",body:JSON.stringify(b)});$("schoolEventMsg").textContent="Event saved.";e.currentTarget.reset()}catch(x){$("schoolEventMsg").textContent=x.message}};
$("guardianCreateForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),b=Object.fromEntries(f);b.consent_verified=f.get("consent_verified")==="1";b.can_view_attendance=f.get("can_view_attendance")==="1";b.can_view_results=f.get("can_view_results")==="1";try{await api("/admin/guardians",{method:"POST",body:JSON.stringify(b)});$("guardianCreateMsg").textContent="Guardian created and linked. Share the temporary password through a secure channel.";e.currentTarget.reset()}catch(x){$("guardianCreateMsg").textContent=x.message}};
$("guardianLinkForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),b=Object.fromEntries(f);b.consent_verified=f.get("consent_verified")==="1";const id=b.guardian_id;delete b.guardian_id;try{await api("/admin/guardians/"+encodeURIComponent(id)+"/link",{method:"POST",body:JSON.stringify(b)});$("guardianLinkMsg").textContent="Student linked to guardian.";e.currentTarget.reset()}catch(x){$("guardianLinkMsg").textContent=x.message}};
async function loadRegistrarCertificates(){
 const box=$("registrarCertificateList"),msg=$("registrarCertificateMsg");if(!box||!msg)return;
 box.replaceChildren();msg.textContent="Loading requests…";
 try{
  const [d,s]=await Promise.all([api("/admin/certificates/requests"),api("/admin/helpdesk/staff")]);
  const staff=s.staff||[];if(!d.requests?.length){msg.textContent="No certificate requests.";return;}
  for(const item of d.requests){
   const card=document.createElement("article");card.className="exam-card";
   const title=document.createElement("h4");title.textContent=item.certificate_type.replaceAll("_"," ")+" · "+item.status;card.append(title);
   const student=document.createElement("p");student.textContent=item.full_name+" ("+item.username+") · "+item.purpose;card.append(student);
   const note=document.createElement("textarea");note.maxLength=2000;note.placeholder="Registrar decision note";note.value=item.registrar_note||"";card.append(note);
   const actions=document.createElement("div");actions.className="action-row";
   const status=document.createElement("select");for(const [value,label] of [["under_review","Under review"],["approved","Approve"],["rejected","Reject"]]){const option=document.createElement("option");option.value=value;option.textContent=label;status.append(option)}status.value=item.status==="submitted"?"under_review":item.status;
   const save=document.createElement("button");save.className="ghost";save.type="button";save.textContent="Save decision";save.disabled=["issued","rejected"].includes(item.status);
   save.onclick=async()=>{try{await api("/admin/certificates/requests/"+encodeURIComponent(item.id),{method:"PATCH",body:JSON.stringify({status:status.value,registrar_note:note.value})});msg.textContent="Registrar decision saved.";await loadRegistrarCertificates()}catch(e){msg.textContent=e.message}};
   actions.append(status,save);card.append(actions);
   if(item.status==="approved"){
    const issue=document.createElement("button");issue.className="primary";issue.type="button";issue.textContent="Issue certificate";
    issue.onclick=async()=>{try{const out=await api("/admin/certificates/requests/"+encodeURIComponent(item.id)+"/issue",{method:"POST",body:"{}"});msg.textContent="Issued "+out.certificate_no+" · Verification code: "+out.verification_code;await loadRegistrarCertificates()}catch(e){msg.textContent=e.message}};
    card.append(issue);
   }
   if(item.certificate_no){
    const issued=document.createElement("p");issued.textContent="Issued: "+item.certificate_no+" · Verification code: "+item.verification_code;card.append(issued);
    if(!item.revoked_at){const reason=document.createElement("input");reason.placeholder="Reason to revoke (required)";reason.maxLength=1000;const revoke=document.createElement("button");revoke.className="ghost";revoke.type="button";revoke.textContent="Revoke certificate";revoke.onclick=async()=>{if(reason.value.trim().length<5){msg.textContent="Enter a revocation reason of at least 5 characters.";return}try{await api("/admin/certificates/issued/"+encodeURIComponent(item.id)+"/revoke",{method:"POST",body:JSON.stringify({reason:reason.value})});msg.textContent="Certificate revoked.";await loadRegistrarCertificates()}catch(e){msg.textContent=e.message}};card.append(reason,revoke)}
   }
   box.append(card);
  }
  msg.textContent="Registrar request list loaded.";
 }catch(e){msg.textContent=e.message}
}
$("registrarCertificateLoad")?.addEventListener("click",loadRegistrarCertificates);
$("helpdeskLoad").onclick=async()=>{try{const [d,s]=await Promise.all([api("/admin/helpdesk/tickets"),api("/admin/helpdesk/staff")]);const box=$("helpdeskList");box.replaceChildren();for(const t of d.tickets||[]){const card=document.createElement("article");card.className="exam-card";const heading=document.createElement("h4");heading.textContent=t.ticket_no+" · "+t.subject;card.append(heading);const detail=document.createElement("p");detail.textContent=t.requester_name+" · "+t.category+" · "+t.status;card.append(detail);const status=document.createElement("select");for(const value of ["open","in_progress","waiting_user","resolved","closed"]){const o=document.createElement("option");o.value=value;o.textContent=value.replaceAll("_"," ");status.append(o)}status.value=t.status;const priority=document.createElement("select");for(const value of ["low","normal","high","urgent"]){const o=document.createElement("option");o.value=value;o.textContent=value;priority.append(o)}priority.value=t.priority;const assignee=document.createElement("select");for(const staff of s.staff||[]){const o=document.createElement("option");o.value=staff.id;o.textContent=staff.full_name+" · "+staff.role;assignee.append(o)}if(t.assigned_to)assignee.value=t.assigned_to;const reply=document.createElement("textarea");reply.placeholder="Response to requester";reply.maxLength=5000;const save=document.createElement("button");save.className="primary";save.type="button";save.textContent="Save, assign & respond";save.onclick=async()=>{try{await api("/admin/helpdesk/tickets/"+encodeURIComponent(t.id),{method:"PATCH",body:JSON.stringify({status:status.value,priority:priority.value,assigned_to:assignee.value,message:reply.value})});$("helpdeskMsg").textContent="Ticket updated, assigned and response recorded.";await $("helpdeskLoad").click()}catch(e){$("helpdeskMsg").textContent=e.message}};card.append(status,priority,assignee,reply,save);box.append(card)}}catch(e){$("helpdeskList").textContent=e.message}};
