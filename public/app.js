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