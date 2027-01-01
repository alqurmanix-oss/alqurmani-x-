"use strict";
(() => {
  if (window.__aqxAdvertiserEntryLoaded) return;
  window.__aqxAdvertiserEntryLoaded = true;

  const IDENTITY_URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const IDENTITY_KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const API_URL = IDENTITY_URL + "/functions/v1/aqx-advertiser-onboarding";
  const DASHBOARD_URL = "https://ads.alqurmanix.com/advertiser-dashboard.html";
  let busy = false;
  let overlay = null;

  function sessionToken() {
    try {
      return sessionStorage.getItem("aqx_session_token") ||
        localStorage.getItem("aqx_session_token") || "";
    } catch (_) { return ""; }
  }

  async function ensureSdk() {
    if (window.supabase?.createClient) return window.supabase;
    await new Promise((resolve, reject) => {
      let script = document.querySelector('script[data-aqx-supabase-sdk="1"]');
      if (script) {
        if (window.supabase?.createClient) return resolve();
        script.addEventListener("load", resolve, { once: true });
        script.addEventListener("error", reject, { once: true });
        return;
      }
      script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js";
      script.async = true;
      script.dataset.aqxSupabaseSdk = "1";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
    if (!window.supabase?.createClient) throw new Error("تعذر تحميل خدمة الحساب الموحد. حدّث الصفحة ثم حاول مرة أخرى.");
    return window.supabase;
  }

  async function request(action) {
    const sdk = await ensureSdk();
    const client = window.__aqxAdvertiserIdentityClient ||
      sdk.createClient(IDENTITY_URL, IDENTITY_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
      });
    window.__aqxAdvertiserIdentityClient = client;
    const { data, error } = await client.auth.getSession();
    const accessToken = data?.session?.access_token || "";
    const token = sessionToken();
    if (error || accessToken.length < 40 || token.length < 30 || token.length > 200) {
      throw new Error("جلسة AQX المركزية غير متاحة. أعد تسجيل الدخول ثم حاول فتح المعلنين.");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          apikey: IDENTITY_KEY,
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
          "x-aqx-session": token
        },
        body: JSON.stringify({ action }),
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result?.success !== true) {
        const messages = {
          AQX_SESSION_INVALID: "جلسة الحساب غير صالحة أو انتهت. سجّل الدخول مجددًا.",
          AQX_SESSION_REQUIRED: "يلزم تسجيل الدخول إلى الحساب الموحد.",
          AQX_EMAIL_UNVERIFIED: "يجب تأكيد بريد حساب AQX أولًا.",
          ADVERTISER_ACCOUNT_NOT_ELIGIBLE: "حالة حساب المعلن لا تسمح بالتفعيل حاليًا. تواصل مع الدعم."
        };
        throw new Error(messages[result?.error] || result?.error || "تعذر إكمال طلب المعلنين الآن.");
      }
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  function addStyles() {
    if (document.getElementById("aqx-advertiser-entry-style")) return;
    const style = document.createElement("style");
    style.id = "aqx-advertiser-entry-style";
    style.textContent = `
      #aqx-advertiser-entry{position:fixed;inset:0;z-index:2147483100;display:grid;place-items:center;padding:18px;background:rgba(11,15,39,.76);backdrop-filter:blur(12px);font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl}
      #aqx-advertiser-entry .aqx-a-card{position:relative;width:min(100%,510px);max-height:min(90vh,760px);overflow:auto;border:1px solid #e7d9b8;border-radius:25px;background:linear-gradient(155deg,#fff 0%,#fbfaff 58%,#f1f4ff 100%);color:#242345;box-shadow:0 32px 100px rgba(0,0,0,.42)}
      #aqx-advertiser-entry .aqx-a-top{height:7px;background:linear-gradient(90deg,#55d7e8,#5545b8,#d7b66b)}
      #aqx-advertiser-entry .aqx-a-inner{padding:27px 28px 25px;text-align:center}
      #aqx-advertiser-entry .aqx-a-mark{width:58px;height:58px;margin:0 auto 14px;display:grid;place-items:center;border-radius:19px;background:linear-gradient(145deg,#5545b8,#28276f);color:#ffe6a8;font:900 17px Arial;box-shadow:0 10px 25px #4237a32e}
      #aqx-advertiser-entry .aqx-a-kicker{color:#8b6a25;font-size:10px;font-weight:900;letter-spacing:1.8px}
      #aqx-advertiser-entry h2{font-size:23px;line-height:1.55;margin:8px 0;color:#29265d;font-weight:900}
      #aqx-advertiser-entry .aqx-a-copy{margin:0 auto 18px;max-width:420px;color:#5e607b;font-size:13px;line-height:2}
      #aqx-advertiser-entry .aqx-a-points{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:18px 0 21px;text-align:right}
      #aqx-advertiser-entry .aqx-a-point{padding:11px 12px;border:1px solid #e6e6f2;border-radius:13px;background:#fff;color:#3d3c67;font-size:12px;font-weight:700;line-height:1.8}
      #aqx-advertiser-entry .aqx-a-point span{display:block;color:#8d83bd;font-size:17px;margin-bottom:2px}
      #aqx-advertiser-entry .aqx-a-note{padding:10px 12px;border:1px solid #e9e3d5;border-radius:12px;background:#fbf8ef;color:#786b4e;font-size:11px;line-height:1.8;margin-bottom:18px}
      #aqx-advertiser-entry .aqx-a-btn{width:100%;min-height:49px;border:0;border-radius:14px;background:linear-gradient(110deg,#5147b7,#377fbb);color:#fff;font:900 14px Cairo,Tahoma,sans-serif;cursor:pointer;box-shadow:0 9px 22px #5147b72b}
      #aqx-advertiser-entry .aqx-a-btn:disabled{opacity:.65;cursor:wait}
      #aqx-advertiser-entry .aqx-a-secondary{margin-top:11px;border:0;background:transparent;color:#77758e;font:700 12px Cairo,Tahoma,sans-serif;cursor:pointer}
      #aqx-advertiser-entry .aqx-a-error{margin-top:13px;color:#b42335;font-size:12px;line-height:1.8}
      #aqx-advertiser-entry .aqx-a-id{direction:ltr;display:inline-block;margin:10px 0;padding:9px 15px;border:1px solid #d8d4ef;border-radius:12px;background:#f3f1ff;color:#302b76;font:900 16px ui-monospace,monospace;letter-spacing:.5px}
      #aqx-advertiser-entry .aqx-a-success{width:62px;height:62px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;background:#e5f8ef;color:#168452;font-size:30px}
      #aqx-advertiser-entry .aqx-a-delivery{margin-top:12px;color:#73718b;font-size:11px;line-height:1.9}
      @media(max-width:480px){#aqx-advertiser-entry .aqx-a-inner{padding:23px 17px}#aqx-advertiser-entry h2{font-size:20px}#aqx-advertiser-entry .aqx-a-points{grid-template-columns:1fr 1fr}}
    `;
    document.head.appendChild(style);
  }

  function closeModal() {
    if (busy) return;
    overlay?.remove();
    overlay = null;
  }

  function createModal() {
    addStyles();
    overlay?.remove();
    overlay = document.createElement("div");
    overlay.id = "aqx-advertiser-entry";
    overlay.innerHTML = `
      <section class="aqx-a-card" role="dialog" aria-modal="true" aria-labelledby="aqx-advertiser-title">
        <div class="aqx-a-top"></div>
        <div class="aqx-a-inner">
          <div class="aqx-a-mark">AQX</div>
          <div class="aqx-a-kicker">AQX ADVERTISERS</div>
          <h2 id="aqx-advertiser-title">حوّل فكرتك إلى حملة تصل لجمهورها</h2>
          <p class="aqx-a-copy">افتح حسابك الإعلاني داخل AQX وابدأ إدارة إعلاناتك من مكان واحد. لوحة المعلنين تساعدك على إنشاء الحملات، واختيار المساحات الإعلانية، ومتابعة الميزانية والنتائج بوضوح.</p>
          <div class="aqx-a-points">
            <div class="aqx-a-point"><span>🎯</span>إنشاء الحملات وتحديد أهدافها</div>
            <div class="aqx-a-point"><span>📍</span>اختيار المساحات الإعلانية</div>
            <div class="aqx-a-point"><span>💳</span>متابعة الميزانية والإنفاق</div>
            <div class="aqx-a-point"><span>📊</span>قياس الظهور والنقرات والنتائج</div>
          </div>
          <div class="aqx-a-note">تفعيل الحساب مجاني ولا يخصم أي أموال. تمويل الحساب أو إنشاء حملة مدفوعة يتم لاحقًا بخطوة مستقلة وبعد مراجعة تفاصيلها.</div>
          <button type="button" class="aqx-a-btn" id="aqx-advertiser-confirm">تأكيد تفعيل حساب معلن</button>
          <button type="button" class="aqx-a-secondary" id="aqx-advertiser-cancel">ليس الآن</button>
          <div class="aqx-a-error" id="aqx-advertiser-error" hidden></div>
        </div>
      </section>`;
    overlay.addEventListener("click", e => { if (e.target === overlay) closeModal(); });
    overlay.querySelector("#aqx-advertiser-cancel").addEventListener("click", closeModal);
    overlay.querySelector("#aqx-advertiser-confirm").addEventListener("click", activate);
    document.body.appendChild(overlay);
    overlay.querySelector("#aqx-advertiser-confirm").focus();
  }

  function showError(message) {
    if (!overlay) createModal();
    const error = overlay.querySelector("#aqx-advertiser-error");
    error.textContent = message;
    error.hidden = false;
  }

  function showSuccess(result) {
    const account = result.account || {};
    const delivery = result.delivery || {};
    const emailText = delivery.email === "sent" ? "تم إرسال بريد التأكيد." : "تعذر إرسال البريد حاليًا؛ سيُعاد المحاولة عند فتح بند المعلنين مرة أخرى.";
    const telegramText = delivery.telegram === "sent" ? "وصل تقرير التفعيل إلى بوت تيليجرام." : "تعذر إرسال تقرير تيليجرام حاليًا؛ سيُعاد المحاولة عند فتح بند المعلنين مرة أخرى.";
    overlay.querySelector(".aqx-a-inner").innerHTML = `
      <div class="aqx-a-success">✓</div>
      <div class="aqx-a-kicker">AQX ADVERTISERS</div>
      <h2>تم تفعيل حساب المعلن بنجاح</h2>
      <p class="aqx-a-copy">أصبح حسابك الإعلاني نشطًا، وأُضيفت شخصية <b>معلن AQX</b> إلى قسم «شخصياتي».</p>
      <div class="aqx-a-id">${account.advertiser_id || result.personality?.slug || "AQX"}</div>
      <div class="aqx-a-delivery">${emailText}<br>${delivery.central_notification === false ? "تعذر تسجيل الإشعار المركزي الآن وسيُعاد التحقق منه." : "تم تسجيل إشعار التفعيل في مركز إشعارات AQX."}<br>${telegramText}</div>
      <button type="button" class="aqx-a-btn" id="aqx-advertiser-open" style="margin-top:19px">الدخول إلى لوحة المعلنين</button>
      <button type="button" class="aqx-a-secondary" id="aqx-advertiser-close">إغلاق</button>`;
    overlay.querySelector("#aqx-advertiser-open").addEventListener("click", () => location.assign(DASHBOARD_URL));
    overlay.querySelector("#aqx-advertiser-close").addEventListener("click", () => { busy = false; closeModal(); });
    busy = false;
  }

  async function activate() {
    if (busy) return;
    busy = true;
    const button = overlay.querySelector("#aqx-advertiser-confirm");
    const error = overlay.querySelector("#aqx-advertiser-error");
    button.disabled = true;
    button.textContent = "جارٍ تفعيل الحساب وربط الخدمات…";
    error.hidden = true;
    try {
      const result = await request("activate");
      if (!result.active || !result.account?.advertiser_id) throw new Error("لم يكتمل تفعيل حساب المعلن.");
      showSuccess(result);
    } catch (e) {
      busy = false;
      button.disabled = false;
      button.textContent = "إعادة المحاولة";
      showError(e?.message || "تعذر تفعيل الحساب الآن. حاول مرة أخرى.");
    }
  }

  async function enterAdvertisers() {
    if (busy) return;
    busy = true;
    try {
      const result = await request("status");
      if (result.active && result.account?.status === "active") {
        if (result.completion_pending) {
          busy = false;
          createModal();
          const button = overlay.querySelector("#aqx-advertiser-confirm");
          button.textContent = "استكمال ربط حساب المعلن";
          showError("حسابك الإعلاني نشط بالفعل، لكن بعض خطوات ربط شخصية المعلن أو الإشعارات لم تكتمل. اضغط لاستكمالها.");
          return;
        }
        location.assign(DASHBOARD_URL);
        return;
      }
      const status = result.account?.status;
      if (status && !["pending", "active"].includes(status)) {
        busy = false;
        createModal();
        const button = overlay.querySelector("#aqx-advertiser-confirm");
        button.disabled = true;
        button.textContent = "التفعيل غير متاح";
        showError("حالة حساب المعلن الحالية (" + status + ") لا تسمح بالتفعيل من هذه البوابة. تواصل مع الدعم.");
        return;
      }
      busy = false;
      createModal();
    } catch (e) {
      busy = false;
      createModal();
      const button = overlay.querySelector("#aqx-advertiser-confirm");
      button.disabled = true;
      button.textContent = "تعذر التحقق من الحساب";
      showError(e?.message || "تعذر التحقق من حسابك. أعد المحاولة بعد قليل.");
    }
  }

  function isAdvertisersLink(item) {
    if (!item) return false;
    const href = item.getAttribute("href") || "";
    const file = item.dataset?.f || "";
    let path = "";
    try { path = new URL(href, location.href).pathname.toLowerCase(); } catch (_) {}
    return path.endsWith("/advertisers.html") ||
      path.endsWith("/advertisers") ||
      file === "advertisers.html" ||
      item.dataset?.page === "advertisers" ||
      (item.textContent || "").replace(/\s+/g, " ").trim() === "المعلنون";
  }

  window.addEventListener("click", event => {
    const item = event.target?.closest?.("a,button,[data-f],[data-page]");
    if (!isAdvertisersLink(item)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    location.assign("https://ads.alqurmanix.com/aqx-advertisers.html");
  }, true);

  if (new URLSearchParams(location.search).get("openAdvertiser") === "1") {
    enterAdvertisers();
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
  });
})();