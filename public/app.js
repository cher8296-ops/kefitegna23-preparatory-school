const $=id=>document.getElementById(id);
const languageToggle=document.getElementById("languageToggle");
const menuToggle=document.getElementById("menuToggle");
const mainNav=document.getElementById("mainNav");
let language="en";
languageToggle.addEventListener("click",()=>{
  language=language==="en"?"om":language==="om"?"am":"en";
  document.documentElement.lang=language;
  document.querySelectorAll("[data-en][data-om][data-am]").forEach(el=>{const value=el.dataset[language]||el.dataset.en;if(value!==undefined){if(el.children.length===0)el.textContent=value;else{const textNode=Array.from(el.childNodes).find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());if(textNode)textNode.textContent=value;}}});
  document.querySelectorAll("[data-label-en][data-label-om][data-label-am]").forEach(el=>el.setAttribute("aria-label",el.dataset["label-"+language]||el.dataset.labelEn));
  menuToggle.setAttribute("aria-expanded",String(mainNav.classList.contains("open")));
  languageToggle.textContent=language==="en"?"Afaan Oromoo":language==="om"?"አማርኛ":"English";
  loadPublicContent();
const resourceSearch=$("resourceSearch");
let cachedPublicResources=[];
if(resourceSearch)resourceSearch.addEventListener("input",()=>{
 const q=resourceSearch.value.trim().toLocaleLowerCase();
 const filtered=cachedPublicResources.filter(x=>[publicField(x,"title"),publicField(x,"description"),x.category,x.mime_type].join(" ").toLocaleLowerCase().includes(q));
 renderPublicResources(filtered);
});
function renderPublicResources(items){
 const container=$("publicResources");if(!container)return;
 const labels=publicContentText[language]||publicContentText.en;container.replaceChildren();
 if(!items.length){container.append(publicNode("p",labels.resourcesEmpty,"content-empty"));return;}
 for(const item of items){
  const article=publicNode("article","","public-content-item");
  article.append(publicNode("h4",publicField(item,"title")));
  const description=publicField(item,"description");if(description)article.append(publicNode("p",description));
  article.append(publicNode("small",[item.category,item.mime_type,Math.max(1,Math.ceil(Number(item.file_size||0)/1024))+" "+labels.bytes].filter(Boolean).join(" · ")));
  const link=publicNode("a",labels.download,"service-link");link.href="/api/public/resources/"+encodeURIComponent(item.id)+"/file";link.setAttribute("download","");article.append(link);container.append(article);
 }
}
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
const publicContentText={
 en:{announcementsEmpty:"No approved announcements are available yet.",eventsEmpty:"No upcoming events have been published yet.",resourcesEmpty:"No public learning resources have been published yet.",loadError:"This section could not be loaded. Please try again later.",download:"Download resource",file:"File",category:"Category",bytes:"KB"},
 om:{announcementsEmpty:"Beeksisawwan hayyamaman ammaaf hin jiru.",eventsEmpty:"Sagantaaleen dhufan ammaaf hin maxxanfamne.",resourcesEmpty:"Qabeenyi barnootaa uummataaf banaa ta'e ammaaf hin maxxanfamne.",loadError:"Kutaan kun amma hin banamne. Maaloo yeroo biraa yaalaa.",download:"Qabeenya buufadhu",file:"Faayilii",category:"Ramaddii",bytes:"KB"},
 am:{announcementsEmpty:"እስካሁን የተፈቀዱ ማስታወቂያዎች የሉም።",eventsEmpty:"የሚቀጥሉ ዝግጅቶች ገና አልታተሙም።",resourcesEmpty:"ለህዝብ የተፈቀዱ የትምህርት ሀብቶች ገና አልታተሙም።",loadError:"ይህ ክፍል አልተጫነም። እባክዎ ቆይተው እንደገና ይሞክሩ።",download:"ሀብቱን ያውርዱ",file:"ፋይል",category:"ምድብ",bytes:"KB"}
};
const publicField=(record,field)=>record[field+"_"+language]||record[field+"_en"]||"";
const publicNode=(tag,text,className)=>{const node=document.createElement(tag);if(className)node.className=className;node.textContent=String(text??"");return node;};
const publicDate=value=>{const date=new Date(Number(value)*1000);return Number.isNaN(date.getTime())?"":new Intl.DateTimeFormat(language==="om"?"om-ET":language==="am"?"am-ET":"en-ET",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Addis_Ababa"}).format(date);};
async function loadPublicContent(){
 const labels=publicContentText[language]||publicContentText.en;
 const targets=[["publicAnnouncements","/public/announcements","announcements"],["publicEvents","/public/events","events"],["publicResources","/public/resources","resources"]];
 const results=await Promise.allSettled(targets.map(([,path])=>publicApi(path)));
 for(let i=0;i<targets.length;i++){
  const [id,,kind]=targets[i],container=$(id),result=results[i];
  if(!container)continue;
  container.replaceChildren();
  if(result.status!=="fulfilled"){
   container.append(publicNode("p",labels.loadError,"content-empty"));
   continue;
  }
  const items=Array.isArray(result.value[kind])?result.value[kind]:[];
  if(kind==="resources"){cachedPublicResources=items;renderPublicResources(items);continue;}
  if(!items.length){
   const empty=kind==="announcements"?labels.announcementsEmpty:kind==="events"?labels.eventsEmpty:labels.resourcesEmpty;
   container.append(publicNode("p",empty,"content-empty"));
   continue;
  }
  for(const item of items){
   const article=publicNode("article","","public-content-item");
   const title=publicField(item,"title");
   if(title)article.append(publicNode("h4",title));
   const description=publicField(item,kind==="announcements"?"body":"description");
   if(description)article.append(publicNode("p",description));
   const metadata=[];
   if(item.category)metadata.push(String(item.category));
   if(kind==="events"){
    const when=publicDate(item.starts_at);if(when)metadata.push(when);
    if(item.venue)metadata.push(String(item.venue));
   }
   if(kind==="resources"){
    if(Number.isFinite(Number(item.file_size)))metadata.push(Math.max(1,Math.ceil(Number(item.file_size)/1024))+" "+labels.bytes);
    if(item.mime_type)metadata.push(String(item.mime_type));
   }
   if(metadata.length)article.append(publicNode("small",metadata.join(" · ")));
   if(kind==="resources"&&item.id){
    const link=publicNode("a",labels.download,"service-link");
    link.href="/api/public/resources/"+encodeURIComponent(item.id)+"/file";
    link.setAttribute("download","");
    article.append(link);
   }
   container.append(article);
  }
 }
}

document.getElementById("certificateVerifyForm").onsubmit=async e=>{
 e.preventDefault();const out=$("certificateVerifyResult");out.textContent="";
 try{const d=await publicApi("/certificates/verify",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});out.textContent=d.valid?"VALID · "+d.certificate_no+" · "+d.certificate_type+" · "+d.student_name:"REVOKED";}
 catch(x){out.textContent=x.message;}
};
document.getElementById("publicAdmissionForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),b=Object.fromEntries(f);b.consent=f.get("consent")==="on";try{const d=await publicApi("/admissions/apply",{method:"POST",body:JSON.stringify(b)});const files=Array.from(document.getElementById("admissionDocuments").files||[]);let uploaded=0;for(const file of files){const fd=new FormData();fd.set("access_code",d.access_code);fd.set("document_type",file.type==="application/pdf"?"transcript":"other");fd.set("file",file);const r=await fetch("/api/admissions/"+encodeURIComponent(d.application_no)+"/documents",{method:"POST",body:fd});const x=await r.json();if(!r.ok)throw Error(x.error||"Document upload failed");uploaded++} $("publicAdmissionMsg").textContent="Application received. Number: "+d.application_no+" · One-time access code: "+d.access_code+" · Documents uploaded: "+uploaded+". Save the code securely.";e.currentTarget.reset()}catch(x){$("publicAdmissionMsg").textContent=x.message}};
document.getElementById("admissionStatusForm").onsubmit=async e=>{e.preventDefault();try{const d=await publicApi("/admissions/status",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});$("admissionStatusMsg").textContent="Status: "+d.application.status+" · Grade "+d.application.applied_grade+" · "+d.application.stream+" · "+(d.application.reviewer_note||"");}catch(x){$("admissionStatusMsg").textContent=x.message}};
document.getElementById("publicHelpdeskForm").onsubmit=async e=>{e.preventDefault();try{const d=await publicApi("/helpdesk/tickets",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});$("publicHelpdeskMsg").textContent="Ticket: "+d.ticket_no+" · Tracking code: "+d.tracking_code+". Save both securely.";e.currentTarget.reset()}catch(x){$("publicHelpdeskMsg").textContent=x.message}};
document.getElementById("publicTicketTrackForm").onsubmit=async e=>{e.preventDefault();try{const d=await publicApi("/helpdesk/track",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});$("publicTicketTrackMsg").textContent=d.ticket.ticket_no+" · "+d.ticket.subject+" · "+d.ticket.status+" · "+d.messages.map(m=>m.message).join(" | ")}catch(x){$("publicTicketTrackMsg").textContent=x.message}};
loadPublicContent();
