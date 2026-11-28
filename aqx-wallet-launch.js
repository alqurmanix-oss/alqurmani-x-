(()=>{"use strict";
const URL="https://fkiokwwztbyztleeuwks.supabase.co";
const KEY="sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
const API=URL+"/functions/v1/aqx-identity";
const WALLET_ORIGIN="https://wallet.alqurmanix.com";
const SESSION_KEY="aqx_session_token";
const frame=document.getElementById("aqx-wallet-frame");
const loading=document.getElementById("loading");
let sessionData=null, sent=false, handoffNonce="";
const goLogin=()=>location.replace("login.html?return_to="+encodeURIComponent(location.href));
async function validateIdentity(){
 if(!window.supabase?.createClient)throw new Error("supabase_sdk_unavailable");
 const client=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}});
 const {data:{session},error}=await client.auth.getSession();
 if(error||!session?.access_token)return null;
 const token=localStorage.getItem(SESSION_KEY)||sessionStorage.getItem(SESSION_KEY)||"";
 if(token.length<20)return null;
 const response=await fetch(API+"/v1/session/check",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+session.access_token,"Content-Type":"application/json","x-aqx-session":token},body:"{}",cache:"no-store",credentials:"omit"});
 const result=await response.json().catch(()=>({}));
 if(!response.ok||result.valid!==true)return null;
 return{access_token:session.access_token,aqx_session_token:token,aqx_session_id:localStorage.getItem("aqx_session_id")||sessionStorage.getItem("aqx_session_id")||""};
}
window.addEventListener("message",event=>{
 if(event.origin!==WALLET_ORIGIN||event.source!==frame.contentWindow||!sessionData)return;
 if(event.data?.type==="AQX_WALLET_READY"&&!sent){
  sent=true;
  handoffNonce=crypto.randomUUID();
  frame.contentWindow.postMessage({type:"AQX_WALLET_IDENTITY_HANDOFF",access_token:sessionData.access_token,aqx_session_token:sessionData.aqx_session_token,aqx_session_id:sessionData.aqx_session_id,nonce:handoffNonce},WALLET_ORIGIN);
 }else if(event.data?.type==="AQX_WALLET_HANDOFF_ACK"&&event.data.nonce===handoffNonce){
  loading.style.opacity="0";setTimeout(()=>{loading.remove();frame.hidden=false},220);
 }else if(event.data?.type==="AQX_WALLET_SESSION_INVALID"){
  goLogin();
 }
});
(async()=>{try{sessionData=await validateIdentity();if(!sessionData){goLogin();return}frame.src=WALLET_ORIGIN+"/wallet.html";}catch(e){console.error("AQX wallet entry:",e);goLogin()}})();
})();