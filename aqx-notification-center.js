(() => {
"use strict";
const URL="https://fkiokwwztbyztleeuwks.supabase.co";
const KEY="sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
const API=URL+"/functions/v1/aqx-identity";
const SESSION="aqx_session_token";
let client=null,userId=null,ready=false,rows=[],unread=0,known=new Set(),busy=null;
let ui=null;

function style(){
 if(document.getElementById("aqx-notification-center-style"))return;
 const s=document.createElement("style");s.id="aqx-notification-center-style";
 s.textContent=
 "#aqx-notification-center-trigger{position:relative!important;cursor:pointer!important;color:#ffd76a!important;filter:drop-shadow(0 0 7px rgba(255,215,106,.65))}"+
 "#aqx-notification-center-count{position:absolute;top:-7px;right:-8px;min-width:19px;height:19px;padding:0 5px;display:none;place-items:center;border-radius:20px;background:#ef4444;color:#fff;font:800 11px Arial;border:2px solid #fff;z-index:3}"+
 "#aqx-notification-center-panel{position:fixed;z-index:2147482000;top:76px;right:16px;width:min(390px,calc(100vw - 24px));max-height:min(72vh,620px);overflow:hidden;display:none;direction:rtl;text-align:right;color:#fff;background:linear-gradient(155deg,#171b4d,#101b37);border:1px solid rgba(255,215,106,.55);border-radius:20px;box-shadow:0 22px 65px rgba(0,0,0,.38);font-family:Cairo,Tahoma,Arial,sans-serif}"+
 "#aqx-notification-center-panel.aqx-open{display:flex;flex-direction:column}"+
 "#aqx-notification-center-panel .aqx-n-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.13)}"+
 "#aqx-notification-center-panel .aqx-n-actions{display:flex;gap:8px;align-items:center}"+
 "#aqx-notification-center-panel button{font:inherit;cursor:pointer}"+
 "#aqx-notification-center-panel .aqx-n-actions button{border:1px solid rgba(255,255,255,.2);border-radius:20px;padding:5px 9px;background:rgba(255,255,255,.08);color:#fff;font-size:11px}"+
 "#aqx-notification-center-panel .aqx-n-list{overflow-y:auto;overflow-x:hidden;padding:8px 10px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}"+
 "#aqx-notification-center-panel .aqx-n-item{display:flex;flex-direction:column;align-items:stretch;flex:0 0 auto;width:100%;margin:0;padding:12px;border:1px solid rgba(255,255,255,.12);border-radius:13px;background:rgba(255,255,255,.055);color:#fff;text-align:right;white-space:normal}"+
 "#aqx-notification-center-panel .aqx-n-item.aqx-unread{border-color:rgba(255,215,106,.48);background:rgba(255,215,106,.09)}"+
 "#aqx-notification-center-panel .aqx-n-title{display:block;font-weight:800;font-size:13px;margin-bottom:5px}"+
 "#aqx-notification-center-panel .aqx-n-body{display:block;color:#d9deef;font-size:12px;line-height:1.8;white-space:normal;overflow-wrap:anywhere}"+
 "#aqx-notification-center-panel .aqx-n-meta{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;gap:8px!important;width:100%!important;margin-top:10px!important;color:#aeb8d2;font-size:11px;box-sizing:border-box!important}"+
 "#aqx-notification-center-panel .aqx-n-field{display:block!important;flex:0 0 100%!important;align-self:stretch!important;box-sizing:border-box!important;width:100%!important;max-width:100%!important;margin:0!important;padding:7px 2px 0!important;border-top:1px solid rgba(255,255,255,.12)!important;line-height:1.8!important;white-space:normal!important;overflow-wrap:anywhere!important;text-align:right!important}"+
 "#aqx-notification-center-panel .aqx-n-empty{padding:30px 18px;text-align:center;color:#c5cbe0;font-size:13px;line-height:1.9}"+
 "#aqx-notification-center-panel .aqx-n-empty strong{display:block;color:#fff;font-size:15px;margin-bottom:5px}"+
 "#aqx-notification-center-panel .aqx-n-empty span{display:block;color:#aeb8d2;font-size:12px}"+
 "@media(max-width:480px){#aqx-notification-center-panel{top:68px;right:8px;width:calc(100vw - 16px)}}";
 document.head.appendChild(s);
}
function message(html){if(ui)ui.list.innerHTML='<div class="aqx-n-empty">'+html+'</div>'}
function initUI(){
 style();
 let trigger=document.querySelector(".bell");
 if(trigger&&trigger.tagName!=="BUTTON")trigger=trigger.querySelector("button");
 if(!trigger){trigger=document.createElement("button");trigger.type="button";trigger.className="bell";trigger.textContent="🔔";trigger.style.cssText="position:fixed;top:16px;right:16px;width:48px;height:48px;border:1px solid rgba(255,215,106,.65);border-radius:50%;background:#29206f;color:#ffd76a;font-size:23px;z-index:1000";document.body.appendChild(trigger)}
 trigger.id="aqx-notification-center-trigger";trigger.setAttribute("aria-label","الإشعارات");trigger.setAttribute("aria-haspopup","dialog");trigger.setAttribute("aria-expanded","false");
 let badge=trigger.querySelector("#aqx-notification-center-count");if(!badge){badge=document.createElement("span");badge.id="aqx-notification-center-count";trigger.appendChild(badge)}
 const old=trigger.closest(".bell")||trigger;const clear=()=>old.querySelectorAll("b").forEach(x=>x.remove());clear();
 window.__aqxLegacyBadgeObserver?.disconnect();window.__aqxLegacyBadgeObserver=new MutationObserver(clear);window.__aqxLegacyBadgeObserver.observe(old,{childList:true,subtree:true});
 let panel=document.getElementById("aqx-notification-center-panel");
 if(!panel){panel=document.createElement("section");panel.id="aqx-notification-center-panel";panel.setAttribute("role","dialog");panel.setAttribute("aria-label","مركز الإشعارات");panel.innerHTML='<div class="aqx-n-head"><strong>مركز الإشعارات</strong><div class="aqx-n-actions"><button type="button" data-aqx-mark-all>قراءة الكل</button><button type="button" data-aqx-close>إغلاق</button></div></div><div class="aqx-n-list" aria-live="polite"></div>';document.body.appendChild(panel)}
 ui={trigger,badge,panel,list:panel.querySelector(".aqx-n-list")};
 trigger.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const open=!panel.classList.contains("aqx-open");panel.classList.toggle("aqx-open",open);trigger.setAttribute("aria-expanded",String(open));if(open){if(ready)load().catch(showLoadError);else message('<strong>جارٍ التحقق من الحساب</strong><span>سيتم تحميل إشعاراتك بعد التحقق من جلسة AQX.</span>')}},true);
 panel.querySelector("[data-aqx-close]").addEventListener("click",()=>{panel.classList.remove("aqx-open");trigger.setAttribute("aria-expanded","false")});
 document.addEventListener("click",e=>{if(panel.classList.contains("aqx-open")&&!panel.contains(e.target)&&!trigger.contains(e.target)){panel.classList.remove("aqx-open");trigger.setAttribute("aria-expanded","false")}});
 panel.querySelector("[data-aqx-mark-all]").addEventListener("click",async()=>{if(!ready)return;const {error}=await client.from("aqx_notifications").update({read_at:new Date().toISOString()}).eq("user_id",userId).is("read_at",null);if(error){console.warn("AQX mark-all-read failed",error.code);return}await load()});
}
function badge(){if(!ui)return;ui.badge.textContent=unread>99?"99+":String(unread);ui.badge.style.display=unread>0?"grid":"none";ui.trigger.setAttribute("aria-label",unread?"الإشعارات، "+unread+" غير مقروء":"الإشعارات")}
function showLoadError(){message('<strong>تعذر تحميل الإشعارات</strong><span>تعذر الاتصال بسجل إشعارات الحساب. أعد المحاولة بعد قليل.</span>')}
function safeUrl(v){return typeof v==="string"&&v.startsWith("/")&&!v.startsWith("//")&&!v.includes("\\")&&!/^[a-z]+:/i.test(v)?v:null}
function render(){
 ui.list.replaceChildren();
 if(!rows.length){const e=document.createElement("div");e.className="aqx-n-empty";e.innerHTML='<div style="font-size:26px">🔔</div><strong>لا توجد إشعارات جديدة</strong><span>ستظهر هنا تنبيهات حسابك وتحديثات خدماتك فور وصولها.</span>';ui.panel.querySelector("[data-aqx-mark-all]").style.display="none";ui.list.appendChild(e);return}
 ui.panel.querySelector("[data-aqx-mark-all]").style.display="inline-block";
 rows.forEach(row=>{const b=document.createElement("button");b.type="button";b.className="aqx-n-item"+(row.read_at?"":" aqx-unread");
 const t=document.createElement("span");t.className="aqx-n-title";t.textContent=row.title||"إشعار من AQX";
 const body=document.createElement("span");body.className="aqx-n-body";body.textContent=row.body||"";
 const meta=document.createElement("span");meta.className="aqx-n-meta";const field=(label,value)=>{const x=document.createElement("span");x.className="aqx-n-field";x.textContent=label+" : "+value;return x};const d=row.created_at?new Date(row.created_at):null;meta.append(field("التصنيف",row.category||"عام"));if(d&&!Number.isNaN(d.getTime()))meta.append(field("التاريخ",d.toLocaleString("ar-EG")));meta.append(field("الحالة",row.read_at?"مقروء":"جديد"));b.append(t,body,meta);
 b.addEventListener("click",async()=>{if(!row.read_at){const {error}=await client.from("aqx_notifications").update({read_at:new Date().toISOString()}).eq("id",row.id).eq("user_id",userId).is("read_at",null);if(error){console.warn("AQX notification read update failed",error.code);return}row.read_at=new Date().toISOString();unread=Math.max(0,unread-1);badge();render()}const dest=safeUrl(row.action_url);if(dest)location.assign(dest)});
 ui.list.appendChild(b)})
}
async function load(){
 if(!ready||busy)return busy;
 busy=(async()=>{const {data,error}=await client.from("aqx_notifications").select("id,user_id,category,title,body,action_url,created_at,read_at,expires_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(50);if(error)throw error;
 const next=(data||[]).filter(x=>!x.expires_at||new Date(x.expires_at).getTime()>Date.now());const ids=new Set(next.map(x=>x.id));if(known.size&&next.some(x=>!known.has(x.id)))tone();known=ids;rows=next;
 const c=await client.from("aqx_notifications").select("id",{count:"exact",head:true}).eq("user_id",userId).is("read_at",null);unread=!c.error&&Number.isFinite(c.count)?c.count:rows.filter(x=>!x.read_at).length;badge();render()})();
 try{await busy}finally{busy=null}
}
function tone(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const a=new C();if(a.state!=="running"){a.close();return}const o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.setValueAtTime(880,a.currentTime);o.frequency.setValueAtTime(1174,a.currentTime+.1);g.gain.setValueAtTime(.0001,a.currentTime);g.gain.exponentialRampToValueAtTime(.09,a.currentTime+.025);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.28);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.3);o.onended=()=>a.close()}catch(_){}}
async function sdk(){
 if(window.supabase?.createClient)return window.supabase;
 await new Promise((ok,no)=>{let x=document.querySelector('script[data-aqx-supabase-sdk="1"]');if(x){if(window.supabase?.createClient)return ok();x.addEventListener("load",ok,{once:true});x.addEventListener("error",no,{once:true});return}x=document.createElement("script");x.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js";x.async=true;x.dataset.aqxSupabaseSdk="1";x.onload=ok;x.onerror=no;document.head.appendChild(x)});
 return window.supabase?.createClient?window.supabase:null
}
async function start(){
 initUI();message('<strong>جارٍ التحقق من الحساب</strong><span>يتم تأمين اتصال مركز الإشعارات…</span>');
 const api=await sdk().catch(()=>null);if(!api?.createClient){message('<strong>تعذر الاتصال بخدمة الإشعارات</strong><span>أعد تحميل الصفحة بعد استقرار الاتصال.</span>');return}
 client=window.__aqxNotificationClient||api.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"},realtime:{params:{eventsPerSecond:10}}});window.__aqxNotificationClient=client;
 const {data:{session},error}=await client.auth.getSession();if(error||!session?.access_token||!session.user?.id){message('<strong>يلزم تسجيل الدخول</strong><span>سجّل الدخول إلى حساب AQX لعرض إشعاراتك الخاصة.</span>');return}
 const token=localStorage.getItem(SESSION)||sessionStorage.getItem(SESSION)||"";if(token.length<30||token.length>100){message('<strong>جلسة AQX غير متاحة</strong><span>أعد تسجيل الدخول من بوابة AQX ثم افتح لوحة المستخدم.</span>');return}
 let response;try{response=await fetch(API+"/v1/session/check",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+session.access_token,"Content-Type":"application/json","x-aqx-session":token},body:"{}",cache:"no-store",credentials:"omit"})}catch(_){message('<strong>تعذر التحقق من الجلسة</strong><span>تحقق من اتصال الإنترنت ثم أعد المحاولة.</span>');return}
 const proof=await response.json().catch(()=>({}));if(!response.ok||proof.valid!==true){message('<strong>جلسة AQX غير صالحة</strong><span>سجّل الدخول مجددًا لعرض إشعاراتك بأمان.</span>');return}
 userId=session.user.id;ready=true;message('<strong>جارٍ تحميل إشعاراتك…</strong>');
 try{await load()}catch(e){console.warn("AQX notification initial load failed",e.code||"unknown");showLoadError()}
 try{await client.realtime.setAuth(session.access_token);const ch=client.channel("aqx-notifications-"+userId).on("postgres_changes",{event:"*",schema:"public",table:"aqx_notifications",filter:"user_id=eq."+userId},()=>load().catch(e=>console.warn("AQX realtime refresh failed",e.code||"unknown"))).subscribe(status=>{if(["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(status))console.warn("AQX notification realtime status",status)});window.__aqxNotificationRealtimeChannel?.unsubscribe();window.__aqxNotificationRealtimeChannel=ch}catch(e){console.warn("AQX realtime setup failed",e?.message||"unknown")}
 if(window.__aqxNotificationPoll)clearInterval(window.__aqxNotificationPoll);window.__aqxNotificationPoll=setInterval(()=>load().catch(()=>{}),20000)
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>start().catch(e=>console.warn("AQX notification center",e)));else start().catch(e=>console.warn("AQX notification center",e));
})();