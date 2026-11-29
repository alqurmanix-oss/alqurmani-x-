(() => {
  "use strict";
  const SUPABASE_URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const SUPABASE_KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const IDENTITY_API = SUPABASE_URL + "/functions/v1/aqx-identity";
  const SESSION_KEY = "aqx_session_token";
  const STYLE_ID = "aqx-notification-center-style";
  const PANEL_ID = "aqx-notification-center-panel";

  const addStyle = () => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #aqx-notification-center-trigger{position:relative;cursor:pointer;z-index:1000}
      #aqx-notification-center-trigger.aqx-notice-fallback{position:fixed;top:16px;right:16px;width:48px;height:48px;border:1px solid rgba(255,215,106,.65);border-radius:50%;background:linear-gradient(145deg,#5140ad,#29206f);color:#fff;font:700 23px Arial;box-shadow:0 8px 28px rgba(30,20,90,.35)}
      #aqx-notification-center-count{position:absolute;top:-6px;right:-7px;min-width:19px;height:19px;padding:0 5px;display:none;place-items:center;border-radius:20px;background:#ef4444;color:#fff;font:800 11px Arial;border:2px solid #fff}
      #aqx-notification-center-panel{position:fixed;z-index:2147482000;top:76px;right:16px;width:min(390px,calc(100vw - 24px));max-height:min(72vh,620px);overflow:hidden;display:none;direction:rtl;text-align:right;color:#fff;background:linear-gradient(155deg,#171b4d,#101b37);border:1px solid rgba(255,215,106,.42);border-radius:20px;box-shadow:0 22px 65px rgba(0,0,0,.38);font-family:Cairo,Tahoma,Arial,sans-serif}
      #aqx-notification-center-panel.aqx-open{display:flex;flex-direction:column}
      #aqx-notification-center-panel .aqx-n-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.13)}
      #aqx-notification-center-panel .aqx-n-head strong{font-size:15px}
      #aqx-notification-center-panel button{font:inherit;cursor:pointer}
      #aqx-notification-center-panel .aqx-n-actions{display:flex;gap:8px;align-items:center}
      #aqx-notification-center-panel .aqx-n-actions button{border:1px solid rgba(255,255,255,.2);border-radius:20px;padding:5px 9px;background:rgba(255,255,255,.08);color:#fff;font-size:11px}
      #aqx-notification-center-panel .aqx-n-list{overflow:auto;padding:8px 10px}
      #aqx-notification-center-panel .aqx-n-item{display:block;width:100%;margin:5px 0;padding:12px;border:1px solid rgba(255,255,255,.12);border-radius:13px;background:rgba(255,255,255,.055);color:#fff;text-align:right}
      #aqx-notification-center-panel .aqx-n-item.aqx-unread{border-color:rgba(255,215,106,.48);background:rgba(255,215,106,.09)}
      #aqx-notification-center-panel .aqx-n-title{display:block;font-weight:800;font-size:13px;margin-bottom:5px}
      #aqx-notification-center-panel .aqx-n-body{display:block;color:#d9deef;font-size:12px;line-height:1.8;white-space:normal;overflow-wrap:anywhere}
      #aqx-notification-center-panel .aqx-n-meta{display:block;margin-top:7px;color:#aeb8d2;font-size:10px}
      #aqx-notification-center-panel .aqx-n-empty{padding:34px 18px;text-align:center;color:#c5cbe0;font-size:13px;line-height:1.9}
      #aqx-notification-center-panel .aqx-n-empty-icon{width:54px;height:54px;margin:0 auto 12px;display:grid;place-items:center;border-radius:50%;background:rgba(255,215,106,.10);border:1px solid rgba(255,215,106,.28);font-size:25px}
      #aqx-notification-center-panel .aqx-n-empty strong{display:block;color:#fff;font-size:15px;margin-bottom:5px}
      #aqx-notification-center-panel .aqx-n-empty span{display:block;color:#aeb8d2;font-size:12px}
      @media(max-width:480px){#aqx-notification-center-panel{top:68px;right:8px;width:calc(100vw - 16px)}}
    `;
    document.head.appendChild(style);
  };

  function safeActionUrl(value) {
    return typeof value === "string" && value.startsWith("/") &&
      !value.startsWith("//") && !value.includes("\\") && !/^[a-z]+:/i.test(value)
      ? value : null;
  }

  async function ensureSupabaseApi() {
    if (window.supabase?.createClient) return window.supabase;
    await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-aqx-supabase-sdk="1"]');
      if (existing) {
        if (window.supabase?.createClient) return resolve();
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js";
      script.async = true;
      script.dataset.aqxSupabaseSdk = "1";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
    return window.supabase?.createClient ? window.supabase : null;
  }

  async function start() {
    const supabaseApi = await ensureSupabaseApi().catch(() => null);
    if (!supabaseApi?.createClient) {
      console.warn("AQX notification center: Supabase SDK unavailable.");
      return;
    }
    const client = window.__aqxNotificationClient || supabaseApi.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
      realtime: { params: { eventsPerSecond: 10 } }
    });
    window.__aqxNotificationClient = client;
    const { data: { session }, error: sessionError } = await client.auth.getSession();
    if (sessionError || !session?.access_token || !session.user?.id) {
      console.warn("AQX notification center: authenticated session unavailable.");
      return;
    }
    const userId = session.user.id;

    const aqxSession = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "";
    if (aqxSession.length < 20) return;

    const verify = await fetch(IDENTITY_API + "/v1/session/check", {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json", "x-aqx-session": aqxSession },
      body: "{}", cache: "no-store", credentials: "omit"
    });
    const verified = await verify.json().catch(() => ({}));
    if (!verify.ok || verified.valid !== true) return;

    addStyle();
    let trigger = document.querySelector(".bell");
    if (trigger?.tagName !== "BUTTON") {
      const innerButton = trigger?.querySelector("button");
      if (innerButton) trigger = innerButton;
    }
    if (!trigger) {
      trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "aqx-notice-fallback";
      trigger.textContent = "🔔";
      trigger.classList.add("aqx-notice-fallback");
      document.body.appendChild(trigger);
    }
    // Remove the legacy dashboard's independent unread counter.
    // The old dashboard styles its stale counter as ".bell b"; the database-backed
    // AQX counter below is now the sole source of unread state.
    const legacyBell = trigger.closest(".bell") || document.querySelector(".bell") || trigger;
    const clearLegacyBadge = () => {
      legacyBell.querySelectorAll("b").forEach(node => node.remove());
    };
    clearLegacyBadge();
    const legacyBadgeObserver = new MutationObserver(clearLegacyBadge);
    legacyBadgeObserver.observe(legacyBell, { childList: true, subtree: true });
    window.__aqxLegacyBadgeObserver = legacyBadgeObserver;

    trigger.id = "aqx-notification-center-trigger";
    trigger.setAttribute("aria-label", "الإشعارات");
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", "false");
    if (trigger.tagName !== "BUTTON") {
      trigger.setAttribute("role", "button");
      trigger.setAttribute("tabindex", "0");
    }

    let badge = trigger.querySelector("#aqx-notification-center-count");
    if (!badge) {
      badge = document.createElement("span");
      badge.id = "aqx-notification-center-count";
      trigger.appendChild(badge);
    }

    let panel = document.getElementById(PANEL_ID);
    if (!panel) {
      panel = document.createElement("section");
      panel.id = PANEL_ID;
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "مركز الإشعارات");
      panel.innerHTML = '<div class="aqx-n-head"><strong>مركز الإشعارات</strong><div class="aqx-n-actions"><button type="button" data-aqx-mark-all>قراءة الكل</button><button type="button" data-aqx-close>إغلاق</button></div></div><div class="aqx-n-list" aria-live="polite"><div class="aqx-n-empty">جارٍ تحميل الإشعارات…</div></div>';
      document.body.appendChild(panel);
    }
    const list = panel.querySelector(".aqx-n-list");
    let rows = [];
    let unreadCount = 0;

    const updateBadge = () => {
      badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
      badge.style.display = unreadCount > 0 ? "grid" : "none";
      trigger.setAttribute("aria-label", unreadCount ? "الإشعارات، " + unreadCount + " غير مقروء" : "الإشعارات");
    };

    const fetchRows = async () => {
      const { data, error } = await client.from("aqx_notifications")
        .select("id,category,title,body,action_url,created_at,read_at,expires_at")
        .order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      rows = (data || []).filter(row => !row.expires_at || new Date(row.expires_at).getTime() > Date.now());
      unreadCount = rows.filter(row => !row.read_at).length;
      const countResult = await client.from("aqx_notifications").select("id", { count: "exact", head: true }).is("read_at", null);
      if (!countResult.error && Number.isFinite(countResult.count)) unreadCount = countResult.count;
      updateBadge();
      renderRows();
    };

    const renderRows = () => {
      list.replaceChildren();
      if (!rows.length) {
        const empty = document.createElement("div");
        empty.className = "aqx-n-empty";
        empty.innerHTML = '<div class="aqx-n-empty-icon" aria-hidden="true">🔔</div><strong>لا توجد إشعارات جديدة</strong><span>ستظهر هنا تنبيهات حسابك وتحديثات خدماتك فور وصولها.</span>';
        panel.querySelector("[data-aqx-mark-all]").style.display = "none";
        list.appendChild(empty);
        return;
      }
      panel.querySelector("[data-aqx-mark-all]").style.display = "inline-block";
      rows.forEach(row => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "aqx-n-item" + (row.read_at ? "" : " aqx-unread");
        const title = document.createElement("span");
        title.className = "aqx-n-title";
        title.textContent = row.title || "إشعار من AQX";
        const body = document.createElement("span");
        body.className = "aqx-n-body";
        body.textContent = row.body || "";
        const meta = document.createElement("span");
        meta.className = "aqx-n-meta";
        const date = row.created_at ? new Date(row.created_at) : null;
        meta.textContent = (row.category || "عام") + (date && !Number.isNaN(date.getTime()) ? " · " + date.toLocaleString("ar-EG") : "") + (row.read_at ? " · مقروء" : " · جديد");
        item.append(title, body, meta);
        item.addEventListener("click", async () => {
          if (!row.read_at) {
            const { error } = await client.from("aqx_notifications").update({ read_at: new Date().toISOString() }).eq("id", row.id).is("read_at", null);
            if (error) { console.warn("AQX notification read update failed:", error.code || "unknown"); return; }
            row.read_at = new Date().toISOString();
            unreadCount = Math.max(0, unreadCount - 1);
            updateBadge();
            renderRows();
          }
          const destination = safeActionUrl(row.action_url);
          if (destination) location.assign(destination);
        });
        list.appendChild(item);
      });
    };

    const openPanel = async () => {
      panel.classList.add("aqx-open");
      trigger.setAttribute("aria-expanded", "true");
      list.innerHTML = '<div class="aqx-n-empty">جارٍ تحديث الإشعارات…</div>';
      try { await fetchRows(); }
      catch (error) {
        console.warn("AQX notification fetch failed:", error.code || "unknown");
        list.innerHTML = '<div class="aqx-n-empty">تعذر تحميل الإشعارات. تحقق من جلسة الحساب ثم أعد المحاولة.</div>';
      }
    };
    const closePanel = () => {
      panel.classList.remove("aqx-open");
      trigger.setAttribute("aria-expanded", "false");
    };

    trigger.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (panel.classList.contains("aqx-open")) closePanel();
      else openPanel();
    }, true);
    trigger.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); trigger.click(); }
    });
    panel.querySelector("[data-aqx-close]").addEventListener("click", closePanel);
    panel.querySelector("[data-aqx-mark-all]").addEventListener("click", async () => {
      const { error } = await client.from("aqx_notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
      if (error) { console.warn("AQX mark-all-read failed:", error.code || "unknown"); return; }
      await fetchRows();
    });
    document.addEventListener("click", event => {
      if (!panel.classList.contains("aqx-open")) return;
      if (!panel.contains(event.target) && !trigger.contains(event.target)) closePanel();
    });
    await fetchRows().catch(error => console.warn("AQX notification initial load failed:", error.code || "unknown"));

    // Live stream: only events belonging to the signed-in AQX user are observed.
    try {
      await client.realtime.setAuth(session.access_token);
      const channelName = "aqx-notifications-" + userId;
      const realtimeChannel = client.channel(channelName)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "aqx_notifications",
          filter: "user_id=eq." + userId
        }, () => {
          fetchRows().catch(error => console.warn("AQX realtime refresh failed:", error.code || "unknown"));
        })
        .subscribe(status => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            console.warn("AQX notification realtime status:", status);
          }
        });
      window.__aqxNotificationRealtimeChannel = realtimeChannel;
    } catch (error) {
      console.warn("AQX notification realtime setup failed:", error?.message || "unknown");
    }

    // Fallback reconciliation in case a device temporarily loses its realtime socket.
    window.setInterval(() => fetchRows().catch(() => {}), 20000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => start().catch(error => console.warn("AQX notification center:", error)));
  else start().catch(error => console.warn("AQX notification center:", error));
})();
