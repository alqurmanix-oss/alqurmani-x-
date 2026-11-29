(()=> {
"use strict";
const SUPABASE_URL="https://fkiokwwztbyztleeuwks.supabase.co";
const SUPABASE_KEY="sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
const SESSION_KEY="aqx_session_token";
const SESSION_CHECK=SUPABASE_URL+"/functions/v1/aqx-identity/v1/session/check";
const $=id=>document.getElementById(id);
const title=$("notification-title"),body=$("notification-body"),meta=$("notification-meta"),actions=$("notification-actions"),state=$("notification-state");
function fail(message){title.textContent="تعذر عرض الإشعار";body.className="error";body.textContent=message;meta.hidden=true;actions.replaceChildren()}
function field(label,value){const box=document.createElement("div");box.className="item";const small=document.createElement("small");small.textContent=label;const strong=document.createElement("strong");strong.textContent=value;box.append(small,strong);return box}
function safeLocalUrl(value){return typeof value==="string"&&value.startsWith("/")&&!value.startsWith("//")&&!value.includes("\\")&&!/^[a-z]+:/i.test(value)?value:null}
function dateText(value){if(!value)return"غير متاح";const d=new Date(value);return Number.isNaN(d.getTime())?"غير متاح":d.toLocaleString("ar-EG",{dateStyle:"full",timeStyle:"short"})}
function sessionToken(){try{return localStorage.getItem(SESSION_KEY)||sessionStorage.getItem(SESSION_KEY)||""}catch(_){return""}}
async function start(){
 const id=new URLSearchParams(location.search).get("id");
 if(!id||id.length>160){fail("رابط الإشعار غير مكتمل. ارجع إلى لوحة التحكم وافتح الإشعار من الجرس مرة أخرى.");return}
 if(!window.supabase?.createClient){fail("تعذر تحميل خدمة عرض الإشعارات. أعد تحميل الصفحة بعد قليل.");return}
 const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}});
 const {data:{session},error:authError}=await client.auth.getSession();
 if(authError||!session?.access_token||!session.user?.id){fail("يلزم تسجيل الدخول إلى حساب AQX لعرض هذا الإشعار.");return}
 const token=sessionToken();
 if(token.length<30||token.length>100){fail("جلسة AQX غير متاحة. ارجع إلى بوابة AQX وأكمل تسجيل الدخول ثم افتح الإشعار.");return}
 let response;
 try{response=await fetch(SESSION_CHECK,{method:"POST",headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token,"Content-Type":"application/json","x-aqx-session":token},body:"{}",cache:"no-store",credentials:"omit"})}
 catch(_){fail("تعذر التحقق من جلسة AQX. تحقق من الاتصال ثم أعد المحاولة.");return}
 const proof=await response.json().catch(()=>({}));
 if(!response.ok||proof.valid!==true){fail("جلسة AQX غير صالحة أو انتهت. سجّل الدخول مجددًا.");return}
 const {data:row,error}=await client.from("aqx_notifications").select("id,user_id,category,title,body,action_url,created_at,read_at,expires_at").eq("id",id).eq("user_id",session.user.id).maybeSingle();
 if(error||!row){fail("هذا الإشعار غير متاح لهذا الحساب، أو لم يعد موجودًا.");return}
 if(row.expires_at&&new Date(row.expires_at).getTime()<=Date.now()){fail("انتهت صلاحية هذا الإشعار ولم يعد متاحًا للعرض.");return}
 title.textContent=row.title||"إشعار من AQX";
 body.className="message";body.textContent=row.body||"لا يحتوي هذا الإشعار على نص إضافي.";
 meta.hidden=false;meta.replaceChildren(field("التصنيف",row.category||"عام"),field("تاريخ الإرسال",dateText(row.created_at)));
 if(!row.read_at){
  const readAt=new Date().toISOString();
  const result=await client.from("aqx_notifications").update({read_at:readAt}).eq("id",row.id).eq("user_id",session.user.id).is("read_at",null);
  if(result.error){state.textContent="تم عرض الإشعار، لكن تعذر تحديث حالة القراءة الآن."}
  else{state.textContent="تم فتح الإشعار وتسجيله كمقروء.";meta.append(field("الحالة","مقروء"))}
 }else{state.textContent="حالة الإشعار: مقروء.";meta.append(field("الحالة","مقروء"))}
 const dest=safeLocalUrl(row.action_url);
 if(dest){const link=document.createElement("a");link.className="btn primary";link.href=dest;link.textContent="فتح الرابط المرتبط بالإشعار ←";actions.append(link)}
 const back=document.createElement("a");back.className="btn";back.href="dashboard-aqx.html";back.textContent="العودة إلى لوحة التحكم";actions.append(back);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>start().catch(()=>fail("حدث خطأ أثناء تحميل الإشعار. أعد المحاولة.")),{once:true});
else start().catch(()=>fail("حدث خطأ أثناء تحميل الإشعار. أعد المحاولة."));
})();