"use strict";
(() => {
  const LAUNCH_API = "https://fkiokwwztbyztleeuwks.supabase.co/functions/v1/aqx-wallet-launch";
  const WALLET_URL = "https://wallet.alqurmanix.com/wallet.html";
  const IDENTITY_URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const IDENTITY_KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  let busy = false;

  function showError(message) {
    document.getElementById("aqx-wallet-launch-error")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "aqx-wallet-launch-error";
    overlay.dir = "rtl";
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(4,10,30,.78);backdrop-filter:blur(15px);font-family:Cairo,Tahoma,sans-serif";
    const panel = document.createElement("section");
    panel.setAttribute("role","alertdialog");
    panel.setAttribute("aria-modal","true");
    panel.style.cssText = "position:relative;width:min(100%,410px);padding:30px 24px 22px;border:1px solid rgba(214,184,112,.65);border-radius:24px;background:radial-gradient(ellipse at 100% 0,rgba(214,184,112,.15),transparent 45%),linear-gradient(155deg,#12214c,#081634);box-shadow:0 30px 90px rgba(0,0,0,.5);color:#fff;text-align:center";
    const emblem=document.createElement("div");
    emblem.textContent="AQX";
    emblem.style.cssText="width:54px;height:54px;margin:0 auto 16px;display:grid;place-items:center;border-radius:17px;background:linear-gradient(145deg,#f0d58c,#b98732);color:#101b3d;font:900 18px Arial;box-shadow:0 8px 25px rgba(194,151,58,.25)";
    const eyebrow=document.createElement("div");
    eyebrow.textContent="AURUM VAULT";
    eyebrow.style.cssText="color:#d6b96e;font:700 10px Arial;letter-spacing:2px;margin-bottom:8px";
    const title=document.createElement("h2");
    title.textContent="تعذر فتح المحفظة";
    title.style.cssText="margin:0 0 10px;font-size:19px;font-weight:900";
    const detail=document.createElement("p");
    detail.textContent=message;
    detail.style.cssText="margin:0 0 20px;color:#c8d0e2;font-size:13px;line-height:2";
    const close=document.createElement("button");
    close.type="button";
    close.textContent="العودة إلى لوحة التحكم";
    close.style.cssText="width:100%;min-height:48px;border:1px solid rgba(255,231,175,.35);border-radius:13px;background:linear-gradient(115deg,#d7b66b,#a77b2d);color:#101b3d;font:900 14px Cairo,Tahoma,sans-serif";
    close.addEventListener("click",()=>overlay.remove());
    panel.append(emblem,eyebrow,title,detail,close);
    overlay.append(panel);
    overlay.addEventListener("click",(event)=>{if(event.target===overlay)overlay.remove()});
    document.body.append(overlay);
    close.focus();
  }

  async function openWallet() {
    if (busy) return;
    busy = true;
    try {
      const sessionToken =
        localStorage.getItem("aqx_session_token") ||
        sessionStorage.getItem("aqx_session_token") ||
        "";
      if (sessionToken.length < 30 || sessionToken.length > 100) {
        showError("لم نعثر على رمز جلسة الهوية داخل اللوحة. أعد تحميل لوحة التحكم بعد إتمام الدخول والفحص الأمني.");
        return;
      }

      if (!window.supabase?.createClient) {
        showError("تعذر تحميل خدمة التحقق من الحساب الموحد. حدّث لوحة التحكم ثم حاول مرة أخرى.");
        return;
      }
      const identityClient = window.supabase.createClient(IDENTITY_URL, IDENTITY_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" }
      });
      const authState = await identityClient.auth.getSession();
      const accessToken = authState.data?.session?.access_token || "";
      if (authState.error || accessToken.length < 30) {
        showError("جلسة الدخول المركزية غير متاحة. أعد تسجيل الدخول ثم افتح المحفظة.");
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let response;
      try {
        response = await fetch(LAUNCH_API, {
          method: "POST",
          mode: "cors",
          headers: {
            "Content-Type": "application/json",
            "apikey": IDENTITY_KEY,
            "Authorization": "Bearer " + accessToken,
            "x-aqx-session": sessionToken
          },
          body: "{}",
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal
        });
      } finally {
        clearTimeout(timeout);
      }

      const raw = await response.text();
      let result = {};
      try { result = raw ? JSON.parse(raw) : {}; } catch {}
      if (!response.ok || result.success !== true ||
          typeof result.service_session_token !== "string" ||
          result.service_session_token.length < 40) {
        const messages = {
          AQX_SESSION_INVALID: "جلسة الهوية انتهت أو لم تعد صالحة. أعد الدخول من المسار المعتاد ثم افتح المحفظة من اللوحة.",
          aqx_session_required: "رمز جلسة الهوية غير موجود. أعد تحميل لوحة التحكم بعد تسجيل الدخول.",
          dashboard_origin_required: "يجب فتح المحفظة من لوحة التحكم المركزية.",
          wallet_launch_unavailable: "وصل الطلب إلى خدمة AQX لكن تعذر إصدار جلسة المحفظة. يلزم فحص إعداد الخدمة.",
          WALLET_LAUNCH_UNAVAILABLE: "خدمة فتح المحفظة غير متاحة مؤقتًا. حاول مرة أخرى لاحقًا.",
          WALLET_ORIGIN_NOT_REGISTERED: "نطاق المحفظة غير مسجل ضمن خدمات الحساب الموحد.",
          DASHBOARD_ORIGIN_REQUIRED: "افتح المحفظة من لوحة تحكم AQX المركزية.",
          server_not_configured: "خدمة فتح المحفظة غير مكتملة الإعداد على الخادم."
        };
        showError(messages[result.error] || ("تعذر إصدار جلسة المحفظة. رمز الاستجابة: " + response.status + "."));
        return;
      }

      window.location.assign(
        WALLET_URL + "#aqx_service_session=" +
        encodeURIComponent(result.service_session_token)
      );
    } catch (error) {
      const message = error?.name === "AbortError"
        ? "انتهت مهلة الاتصال بخدمة AQX بعد 15 ثانية. تحقق من الاتصال ثم حاول مرة واحدة."
        : "لم يصل المتصفح إلى خدمة فتح المحفظة. قد يكون الاتصال أو طلب CORS محجوبًا؛ أعد المحاولة بعد تحديث اللوحة.";
      console.error("AQX wallet launch failed:", error?.name || "network_error");
      showError(message);
    } finally {
      busy = false;
    }
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.('[data-f="wallet.html"]');
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
    openWallet();
  }, true);
})();
