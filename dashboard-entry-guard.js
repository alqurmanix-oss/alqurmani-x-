"use strict";

/*
 * AQX central dashboard entry guard.
 * Uses the existing Supabase Auth session and existing AQX normal session.
 * It does not create, renew, or replace either session.
 */
(() => {
  const SUPABASE_URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const SUPABASE_KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const IDENTITY = SUPABASE_URL + "/functions/v1/aqx-identity";
  const SOC = SUPABASE_URL + "/functions/v1/aqx-soc";
  const LOGIN_URL = "https://id.alqurmanix.com/login.html";
  const SECURE_URL = "https://id.alqurmanix.com/secure-aqx.html";
  const STORAGE = {
    session: "aqx_session_token",
    sessionId: "aqx_session_id",
    restricted: "aqx_restricted_session_token",
    restrictedId: "aqx_restricted_session_id",
    proof: "aqx_login_proof",
    ticket: "aqx_redirect_ticket"
  };

  document.documentElement.classList.add("aqx-gate-pending");

  function redirect(url) {
    window.location.replace(url);
  }

  function clearAqxNormalSession() {
    for (const key of [STORAGE.session, STORAGE.sessionId, STORAGE.proof, STORAGE.ticket]) {
      try { sessionStorage.removeItem(key); } catch {}
    }
  }

  async function post(url, accessToken, sessionToken, body) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-aqx-session": sessionToken
      },
      body: JSON.stringify(body || {}),
      cache: "no-store",
      credentials: "omit"
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  }

  async function initialize() {
    try {
      if (location.origin !== "https://id.alqurmanix.com") {
        throw new Error("UNTRUSTED_DASHBOARD_ORIGIN");
      }

      let restrictedToken = "";
      let sessionToken = "";
      try {
        restrictedToken = sessionStorage.getItem(STORAGE.restricted) || "";
        sessionToken = sessionStorage.getItem(STORAGE.session) || "";
      } catch {
        throw new Error("SESSION_STORAGE_UNAVAILABLE");
      }

      if (restrictedToken) {
        redirect(SECURE_URL);
        return;
      }

      if (!sessionToken || sessionToken.length < 30 || sessionToken.length > 100) {
        clearAqxNormalSession();
        redirect(LOGIN_URL);
        return;
      }

      const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false
        }
      });

      const auth = await supabase.auth.getSession();
      const accessToken = auth.data?.session?.access_token || "";
      if (auth.error || !accessToken) {
        clearAqxNormalSession();
        redirect(LOGIN_URL);
        return;
      }

      const session = await post(
        IDENTITY + "/v1/session/check",
        accessToken,
        sessionToken,
        {}
      );

      if (!session.response.ok || session.data.valid !== true) {
        clearAqxNormalSession();
        redirect(LOGIN_URL);
        return;
      }

      const security = await post(
        SOC + "/v1/check",
        accessToken,
        sessionToken,
        { action: "dashboard_access", client_telemetry: { source: "dashboard_entry_guard" } }
      );

      if (
        !security.response.ok ||
        security.data.success !== true ||
        security.data.decision !== "allow" ||
        security.data.verified !== true
      ) {
        clearAqxNormalSession();
        redirect(LOGIN_URL);
        return;
      }

      document.documentElement.classList.remove("aqx-gate-pending");
    } catch {
      clearAqxNormalSession();
      redirect(LOGIN_URL);
    }
  }

  initialize();
})();
