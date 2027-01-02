(()=>{"use strict";
const onboarding="https://ads.alqurmanix.com/advertiser-onboarding.html";
const norm=e=>(e?.textContent||"").replace(/\\s+/g," ").trim();
const params=new URLSearchParams(location.search);
const chooseAdvertiserTab=()=>{
  if(params.get("character")!=="advertiser")return false;
  const candidates=[...document.querySelectorAll("#tabs button,#tabs [role=tab],#tabs [data-role],#tabs a,#tabs [role=button],button[role=tab],[role=tab],button,a,[role=button]")];
  const tab=candidates.find(e=>/^(شخصية المعلن|المعلن|معلن)$/.test(norm(e))||norm(e).includes("شخصية المعلن"));
  if(!tab)return false;
  tab.click();
  params.delete("character");
  const query=params.toString();
  history.replaceState(null,"",location.pathname+(query?"?"+query:"")+location.hash);
  return true;
};
document.addEventListener("click",e=>{
  const path=e.composedPath?.()||[e.target];
  for(const node of path){
    if(!(node instanceof Element))continue;
    const candidates=[node,...(node.querySelectorAll?.("*")||[])];
    if(candidates.some(el=>/تعديل\\s+البيانات/.test(norm(el))&&norm(el).length<50)){
      e.preventDefault();
      e.stopImmediatePropagation();
      location.assign(onboarding);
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
  setTimeout(()=>observer.disconnect(),15000);
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();