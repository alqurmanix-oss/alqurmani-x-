(() => {
  "use strict";
  const URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const API = URL + "/functions/v1/aqx-identity";
  const WALLET_ORIGIN = "https://wallet.alqurmanix.com";
  const SESSION_KEY = "aqx_session_token";
  const root = document.getElementById("wallet-launch");
  const status = document.getElementById("wallet-status");
  const openButton = document.getElementById("open-wallet");
  let sessionData = null;
  let popup = null;
  let nonce = "";
  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.style.color = error ? "#ffb6a8" : "#d9e6f4";
  };
  const goLogin = () => location.replace("login.html?return_to=" + encodeURIComponent(location.href));
  async function validateIdentity() {
    if (!window.supabase?.createClient) throw new Error("تعذر تحميل مكتبة الهوية.");
    const client = window.supabase.createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
    });
    const { data: { session }, error } = await client.auth.getSession();
    if (error || !session?.access_token) return null;
    const aqxSession = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "";
    if (aqxSession.length < 20) return null;
    const response = await fetch(API + "/v1/session/check", {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json", "x-aqx-session": aqxSession },
      body: "{}", cache: "no-store", credentials: "omit"
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.valid !== true) return null;
    return { access_token: session.access_token, aqx_session_token: aqxSession,
      aqx_session_id: localStorage.getItem("aqx_session_id") || sessionStorage.getItem("aqx_session_id") || "" };
  }
  window.addEventListener("message", event => {
    if (event.origin !== WALLET_ORIGIN || !popup || event.source !== popup) return;
    if (event.data?.type === "AQX_WALLET_READY" && sessionData) {
      nonce = crypto.randomUUID();
      popup.postMessage({ type: "AQX_WALLET_IDENTITY_HANDOFF", access_token: sessionData.access_token,
        aqx_session_token: sessionData.aqx_session_token, aqx_session_id: sessionData.aqx_session_id, nonce }, WALLET_ORIGIN);
      setStatus("تم التحقق من جلسة AQX وإرسال تصريح الدخول الآمن للمحفظة…");
    } else if (event.data?.type === "AQX_WALLET_HANDOFF_ACK" && event.data.nonce === nonce) {
      setStatus("تم ربط جلسة AQX. أكمل الدخول في نافذة المحفظة.");
    }
  });
  (async () => {
    try {
      sessionData = await validateIdentity();
      if (!sessionData) { goLogin(); return; }
      openButton.disabled = false;
      setStatus("جلسة AQX صالحة. اضغط لفتح المحفظة وربطها بجلسة الحساب الحالية.");
    } catch (error) {
      console.error("AQX wallet launcher:", error);
      setStatus("تعذر التحقق من جلسة الحساب حاليًا. أعد تحميل الصفحة.", true);
    }
  })();
  openButton.addEventListener("click", () => {
    if (!sessionData) { goLogin(); return; }
    popup = window.open(WALLET_ORIGIN + "/login.html", "AQX_WALLET", "popup,width=480,height=820");
    if (!popup) { setStatus("المتصفح منع النافذة الجديدة. اسمح بفتح النوافذ المنبثقة لهذا الموقع ثم أعد المحاولة.", true); return; }
    setStatus("جارٍ انتظار واجهة المحفظة لتأكيد الربط الآمن…");
  });
})();