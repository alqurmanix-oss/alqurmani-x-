"use strict";

(() => {
  const SUPABASE_URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const SUPABASE_KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const IDENTITY = SUPABASE_URL + "/functions/v1/aqx-identity";
  const ALLOWED_PAGES = new Set([
    "account-deleted-retention.html",
    "account-closed.html",
    "account-inactive.html",
    "account-paused.html",
    "account-under-review.html",
    "account-permanently-banned.html",
    "account-suspended.html",
    "account-restricted.html",
    "email-abuse-blocked.html",
    "email-registration-blocked.html"
  ]);
  const $ = (id) => document.getElementById(id);
  const statusBox = $("stateStatus");
  const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  function message(value, kind = "") {
    statusBox.textContent = value;
    statusBox.className = "notice " + kind;
  }

  function formatDate(value) {
    if (!value) return "غير محدد";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "غير محدد";
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "long",
      timeStyle: "short"
    }).format(date);
  }

  async function post(path, accessToken, restrictedToken = "") {
    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: "Bearer " + accessToken,
      "Content-Type": "application/json",
      Accept: "application/json"
    };
    if (restrictedToken) headers["x-aqx-restricted-session"] = restrictedToken;
    const response = await fetch(IDENTITY + path, {
      method: "POST",
      headers,
      body: "{}",
      cache: "no-store",
      credentials: "omit"
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  }

  function goToStatusPage(path) {
    if (typeof path !== "string" || !ALLOWED_PAGES.has(path)) return false;
    if (location.pathname.endsWith("/" + path)) return false;
    location.replace(new URL(path, location.href).toString());
    return true;
  }

  async function initialize() {
    try {
      const auth = await supabase.auth.getSession();
      const accessToken = auth.data?.session?.access_token || "";
      const restrictedToken = sessionStorage.getItem("aqx_restricted_session_token") || "";

      if (!accessToken || !restrictedToken) {
        throw new Error("TEMPORARY_SESSION_REQUIRED");
      }

      const sessionCheck = await post(
        "/v1/restricted-session/check",
        accessToken,
        restrictedToken
      );

      if (
        !sessionCheck.response.ok ||
        sessionCheck.data.valid !== true ||
        sessionCheck.data.restricted !== true
      ) {
        sessionStorage.removeItem("aqx_restricted_session_token");
        sessionStorage.removeItem("aqx_restricted_session_id");
        throw new Error("TEMPORARY_SESSION_EXPIRED");
      }

      const statusResult = await post("/v1/me/status", accessToken);
      if (!statusResult.response.ok || statusResult.data.success !== true) {
        throw new Error("ACCOUNT_STATUS_UNAVAILABLE");
      }

      const state = statusResult.data;
      const expected = document.body.dataset.expectedStatus;
      const currentPage = location.pathname.split("/").pop() || "";
      if (
        state.status !== expected ||
        typeof state.details_path !== "string" ||
        state.details_path !== currentPage
      ) {
        if (goToStatusPage(state.details_path)) return;
        throw new Error("ACCOUNT_STATUS_CHANGED");
      }

      $("stateLabel").textContent = state.label || "حالة الحساب";
      $("stateReason").textContent = state.reason || "لا توجد تفاصيل إضافية متاحة.";
      $("stateStarted").textContent = formatDate(state.started_at || state.requested_at);
      $("stateExpires").textContent = formatDate(state.expires_at || state.grace_ends_at);
      $("statePermanence").textContent = state.permanent === true
        ? "دائمة وفق السجل الحالي"
        : "غير دائمة أو قابلة للمراجعة وفق سياسة الحالة";
      $("stateAppeal").textContent = state.appeal_allowed === true
        ? "متاح وفق سياسة الحالة"
        : "غير متاح لهذه الحالة";
      $("stateReactivation").textContent = state.reactivation_allowed === true
        ? "متاحة وفق إجراءات AQX"
        : "غير متاحة لهذه الحالة";

      $("stateDetails").hidden = false;
      $("stateLoading").hidden = true;
      message("تم التحقق من الجلسة المؤقتة وحالة الحساب من محرك الهوية.", "success");
    } catch (error) {
      $("stateLoading").hidden = true;
      const text = error?.message === "TEMPORARY_SESSION_REQUIRED"
        ? "يلزم الدخول عبر بوابة AQX للحصول على جلسة عرض مؤقتة."
        : error?.message === "TEMPORARY_SESSION_EXPIRED"
        ? "انتهت الجلسة المؤقتة. أعد تسجيل الدخول لعرض حالة الحساب."
        : "تعذر التحقق من حالة الحساب حاليًا. أعد الدخول عبر بوابة AQX.";
      message(text, "error");
      $("stateDetails").hidden = true;
    }
  }

  $("refreshState").addEventListener("click", () => location.reload());
  initialize();
})();