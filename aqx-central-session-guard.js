(() => {
  "use strict";
  const URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const API = URL + "/functions/v1/aqx-identity";
  const SESSION_KEY = "aqx_session_token";
  const login = () => "login.html?return_to=" + encodeURIComponent(location.href);
  const fail = (message) => {
    document.documentElement.classList.remove("aqx-session-pending");
    document.body.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#10172a;color:#fff;font:16px Cairo,Arial,sans-serif;text-align:center"><section><h2>تعذر التحقق من جلسة AQX</h2><p>' + message + '</p><a href="' + login() + '" style="color:#f3d47b">إعادة تسجيل الدخول</a></section></main>';
  };
  (async () => {
    try {
      if (!window.supabase?.createClient) throw new Error("تعذر تحميل خدمة التحقق.");
      const client = window.supabase.createClient(URL, KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
      });
      const [{ data: { session }, error }] = await Promise.all([client.auth.getSession()]);
      if (error || !session?.access_token) { location.replace(login()); return; }
      const aqxSession = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "";
      if (aqxSession.length < 20) { location.replace(login()); return; }
      const response = await fetch(API + "/v1/session/check", {
        method: "POST",
        headers: {
          apikey: KEY,
          Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json",
          "x-aqx-session": aqxSession
        },
        body: "{}",
        cache: "no-store",
        credentials: "omit"
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.valid !== true) { location.replace(login()); return; }
      document.documentElement.classList.remove("aqx-session-pending");
    } catch (error) {
      console.error("AQX central session guard:", error);
      fail("تعذر الاتصال بمحرك الهوية للتحقق من الجلسة. لم نعرض اللوحة دون تحقق.");
    }
  })();
})();