"use strict";
(() => {
  const LAUNCH_API = "https://fkiokwwztbyztleeuwks.supabase.co/functions/v1/aqx-wallet-launch";
  const WALLET_URL = "https://wallet.alqurmanix.com/wallet.html";
  let busy = false;

  function showError(message) {
    if (typeof window.modal === "function") {
      window.modal('<h2>تعذر فتح المحفظة</h2><p class="muted" style="margin:12px 0">' +
        message.replace(/[&<>"]/g, "") + '</p><button class="btn" data-x>حسنًا</button>');
    } else {
      window.alert(message);
    }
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
        showError("جلسة AQX غير متاحة في لوحة التحكم. أعد تحميل اللوحة بعد إتمام تسجيل الدخول والفحص الأمني.");
        return;
      }

      const response = await fetch(LAUNCH_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_",
          "x-aqx-session": sessionToken
        },
        body: "{}",
        cache: "no-store",
        credentials: "omit"
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true ||
          typeof result.service_session_token !== "string" ||
          result.service_session_token.length < 40) {
        const messages = {
          AQX_SESSION_INVALID: "انتهت جلسة AQX أو لم تعد صالحة. ارجع إلى مسار تسجيل الدخول المعتاد.",
          aqx_session_required: "جلسة AQX غير موجودة. افتح لوحة التحكم بعد تسجيل الدخول.",
          dashboard_origin_required: "يجب فتح المحفظة من لوحة التحكم المركزية."
        };
        showError(messages[result.error] || "تعذر إنشاء جلسة المحفظة من جلسة لوحة التحكم الحالية.");
        return;
      }

      window.location.assign(
        WALLET_URL + "#aqx_service_session=" +
        encodeURIComponent(result.service_session_token)
      );
    } catch (error) {
      showError("تعذر الاتصال بخدمة فتح المحفظة. حاول مرة أخرى.");
    } finally {
      busy = false;
    }
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest('[data-f="wallet.html"]');
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
    openWallet();
  }, true);
})();
