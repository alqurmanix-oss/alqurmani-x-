(()=>{"use strict";
const onboarding="https://ads.alqurmanix.com/advertiser-onboarding.html";
const norm=e=>(e?.textContent||"").replace(/\\s+/g," ").trim();
const params=new URLSearchParams(location.search);
const chooseAdvertiserTab=()=>{
  if(params.get("character")!=="advertiser")return false;
  const tabs=[...document.querySelectorAll("#tabs button,#tabs [role=tab],#tabs a,#tabs [role=button]")];
  const tab=tabs.find(e=>/شخصية\\s*المعلن|المعلن/.test(norm(e)));
  if(!tab)return false;
  tab.click();
  params.delete("character");
  const query=params.toString();
  history.replaceState(null,"",location.pathname+(query?"?"+query:"")+location.hash);
  return true;
};
const goToOnboarding=e=>{
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();
  location.href=onboarding;
};
document.addEventListener("click",e=>{
  const panel=document.getElementById("panel");
  if(!panel)return;
  const path=typeof e.composedPath==="function"?e.composedPath():[e.target];
  for(const item of path){
    if(!(item instanceof Element))continue;
    if(!panel.contains(item))continue;
    const control=item.closest('button,a,[role="button"],[onclick],[data-action],.clickable')||item;
    if(!panel.contains(control))continue;
    const label=[
      norm(control),
      control.getAttribute("aria-label")||"",
      control.getAttribute("title")||"",
      control.getAttribute("data-action")||"",
      control.getAttribute("data-say")||""
    ].join(" ");
    if(/تعديل/.test(label)){
      goToOnboarding(e);
      return;
    }
  }
},true);
const start=()=>{
  if(chooseAdvertiserTab())return;
  if(params.get("character")!=="advertiser")return;
  const observer=new MutationObserver(()=>{
    if(chooseAdvertiserTab())observer.disconnect();
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(()=>observer.disconnect(),20000);
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();