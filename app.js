const languageToggle=document.getElementById("languageToggle");
const menuToggle=document.getElementById("menuToggle");
const mainNav=document.getElementById("mainNav");
let language="en";
languageToggle.addEventListener("click",()=>{
  language=language==="en"?"om":"en";
  document.documentElement.lang=language;
  document.querySelectorAll("[data-en][data-om]").forEach(el=>el.textContent=el.dataset[language]);
  languageToggle.textContent=language==="en"?"Afaan Oromoo":"English";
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