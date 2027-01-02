(()=>{"use strict";
const params=new URLSearchParams(location.search);
if(params.get("character")!=="advertiser")return;
const norm=e=>(e?.textContent||"").replace(/\s+/g," ").trim();
const choose=()=>{
  const candidates=[...document.querySelectorAll("#tabs button,#tabs [role=tab],#tabs [data-role],#tabs a,#tabs [role=button],button[role=tab],[role=tab],button,a,[role=button]")];
  const tab=candidates.find(e=>{
    const t=norm(e);
    return /^(شخصية المعلن|المعلن|معلن)$/.test(t)||t.includes("شخصية المعلن");
  });
  if(!tab)return false;
  tab.click();
  params.delete("character");
  const query=params.toString();
  history.replaceState(null,"",location.pathname+(query?"?"+query:"")+location.hash);
  return true;
};
const start=()=>{
  if(choose())return;
  const observer=new MutationObserver(()=>{
    if(choose())observer.disconnect();
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(()=>observer.disconnect(),15000);
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();