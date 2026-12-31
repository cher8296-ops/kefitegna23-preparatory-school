const $=id=>document.getElementById(id);
const languageToggle=document.getElementById("languageToggle");
const menuToggle=document.getElementById("menuToggle");
const mainNav=document.getElementById("mainNav");
let language="en";
languageToggle.addEventListener("click",()=>{
  language=language==="en"?"om":language==="om"?"am":"en";
  document.documentElement.lang=language;
  document.querySelectorAll("[data-en][data-om][data-am]").forEach(el=>{const value=el.dataset[language]||el.dataset.en;if(value!==undefined)el.textContent=value;});
  document.querySelectorAll("[data-label-en][data-label-om][data-label-am]").forEach(el=>el.setAttribute("aria-label",el.dataset["label-"+language]||el.dataset.labelEn));
  menuToggle.setAttribute("aria-expanded",String(mainNav.classList.contains("open")));
  languageToggle.textContent=language==="en"?"Afaan Oromoo":language==="om"?"አማርኛ":"English";
});
menuToggle.addEventListener("click",()=>{
  const opened=mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded",String(opened));
});
mainNav.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded","false");
}));
document.getElementById("year").textContent=new Date().getFullYear();
const publicApi=async(path,options={})=>{const r=await fetch("/api"+path,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});const d=await r.json().catch(()=>({error:"Unexpected server response"}));if(!r.ok)throw Error(d.error||"Request failed");return d};
const publicEsc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function loadPublicContent(){try{const [a,e,r]=await Promise.all([publicApi("/public/announcements"),publicApi("/public/events"),publicApi("/public/resources")]);$("publicAnnouncements").innerHTML=a.announcements.length?a.announcements.map(x=>'<article><h4>'+publicEsc(x["title_"+language]||x.title_en)+'</h4><p>'+publicEsc(x["body_"+language]||x.body_en)+'</p><small>'+publicEsc(x.category)+'</small></article>').join(""):"No published announcements."; $("publicEvents").innerHTML=e.events.length?e.events.map(x=>'<article><h4>'+publicEsc(x["title_"+language]||x.title_en)+'</h4><p>'+publicEsc(x["description_"+language]||x.description_en)+'</p><small>'+publicEsc(x.venue)+' · '+new Date(x.starts_at*1000).toLocaleString()+'</small></article>').join(""):"No upcoming published events."; $("publicResources").innerHTML=r.resources.length?r.resources.map(x=>'<article><strong>'+publicEsc(x["title_"+language]||x.title_en)+'</strong><p>'+publicEsc(x["description_"+language]||x.description_en)+'</p><small>'+publicEsc(x.category)+' · '+Math.ceil(x.file_size/1024)+' KB</small></article>').join(""):"No public resources published."}catch(e){["publicAnnouncements","publicEvents","publicResources"].forEach(id=>$(id).textContent=e.message)}}
document.getElementById("publicAdmissionForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),b=Object.fromEntries(f);b.consent=f.get("consent")==="on";try{const d=await publicApi("/admissions/apply",{method:"POST",body:JSON.stringify(b)});const files=Array.from(document.getElementById("admissionDocuments").files||[]);let uploaded=0;for(const file of files){const fd=new FormData();fd.set("access_code",d.access_code);fd.set("document_type",file.type==="application/pdf"?"transcript":"other");fd.set("file",file);const r=await fetch("/api/admissions/"+encodeURIComponent(d.application_no)+"/documents",{method:"POST",body:fd});const x=await r.json();if(!r.ok)throw Error(x.error||"Document upload failed");uploaded++} $("publicAdmissionMsg").textContent="Application received. Number: "+d.application_no+" · One-time access code: "+d.access_code+" · Documents uploaded: "+uploaded+". Save the code securely.";e.currentTarget.reset()}catch(x){$("publicAdmissionMsg").textContent=x.message}};
document.getElementById("admissionStatusForm").onsubmit=async e=>{e.preventDefault();try{const d=await publicApi("/admissions/status",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});$("admissionStatusMsg").textContent="Status: "+d.application.status+" · Grade "+d.application.applied_grade+" · "+d.application.stream+" · "+(d.application.reviewer_note||"");}catch(x){$("admissionStatusMsg").textContent=x.message}};
document.getElementById("publicHelpdeskForm").onsubmit=async e=>{e.preventDefault();try{const d=await publicApi("/helpdesk/tickets",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});$("publicHelpdeskMsg").textContent="Ticket: "+d.ticket_no+" · Tracking code: "+d.tracking_code+". Save both securely.";e.currentTarget.reset()}catch(x){$("publicHelpdeskMsg").textContent=x.message}};
document.getElementById("publicTicketTrackForm").onsubmit=async e=>{e.preventDefault();try{const d=await publicApi("/helpdesk/track",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});$("publicTicketTrackMsg").textContent=d.ticket.ticket_no+" · "+d.ticket.subject+" · "+d.ticket.status+" · "+d.messages.map(m=>m.message).join(" | ")}catch(x){$("publicTicketTrackMsg").textContent=x.message}};
loadPublicContent();
