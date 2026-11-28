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
  const localCurrency = () => {
    const lang = navigator.language || "ar";
    const match = lang.match(/(?:-|_)([A-Za-z]{2})(?:$|-)/);
    let zone = "UTC";
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (_) {}
    const byZone = { "Africa/Cairo":"EG", "Asia/Riyadh":"SA", "Asia/Dubai":"AE", "Asia/Kuwait":"KW",
      "Asia/Qatar":"QA", "Asia/Bahrain":"BH", "Asia/Muscat":"OM", "Europe/London":"GB",
      "America/New_York":"US", "America/Chicago":"US", "America/Denver":"US", "America/Los_Angeles":"US",
      "America/Toronto":"CA", "Australia/Sydney":"AU", "Europe/Berlin":"DE", "Europe/Paris":"FR",
      "Europe/Rome":"IT", "Europe/Madrid":"ES", "Europe/Amsterdam":"NL", "Europe/Istanbul":"TR",
      "Asia/Karachi":"PK", "Asia/Kolkata":"IN" };
    const region = byZone[zone] || (match ? match[1].toUpperCase() : "");
    const currencies = {EG:"EGP",US:"USD",GB:"GBP",SA:"SAR",AE:"AED",KW:"KWD",QA:"QAR",BH:"BHD",
      OM:"OMR",JO:"JOD",MA:"MAD",DZ:"DZD",TN:"TND",TR:"TRY",DE:"EUR",FR:"EUR",IT:"EUR",
      ES:"EUR",NL:"EUR",CA:"CAD",AU:"AUD",IN:"INR",PK:"PKR"};
    const countries = {EG:"مصر",US:"الولايات المتحدة",GB:"المملكة المتحدة",SA:"السعودية",AE:"الإمارات",
      KW:"الكويت",QA:"قطر",BH:"البحرين",OM:"عُمان",JO:"الأردن",MA:"المغرب",DZ:"الجزائر",
      TN:"تونس",TR:"تركيا",DE:"ألمانيا",FR:"فرنسا",IT:"إيطاليا",ES:"إسبانيا",NL:"هولندا",
      CA:"كندا",AU:"أستراليا",IN:"الهند",PK:"باكستان"};
    return { currency: currencies[region] || "USD", country: countries[region] || region || "غير محدد", lang };
  };
  async function loadWalletCard(session, aqxSession) {
    const card = document.querySelector(".wal.money");
    if (!card) return;
    const amountNode = card.querySelector(".num");
    const localNode = card.querySelector("#local");
    const local = localCurrency();
    try {
      const headers = { apikey: KEY, Authorization: "Bearer " + session.access_token, "Content-Type": "application/json", "x-aqx-session": aqxSession };
      const summaryResponse = await fetch(URL + "/rest/v1/rpc/aqx_wallet_my_summary", {
        method: "POST", headers, body: "{}", cache: "no-store", credentials: "omit"
      });
      if (!summaryResponse.ok) throw new Error("wallet_summary_unavailable");
      const summary = await summaryResponse.json();
      const accounts = (Array.isArray(summary.accounts) ? summary.accounts : [])
        .filter(a => a.scope === "central" && a.status === "active" && a.currency === "USD");
      const account = accounts[0] || null;
      const currency = "USD";
      const balance = Number(account?.balance || 0);
      if (amountNode) amountNode.textContent = new Intl.NumberFormat(local.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(balance) + " " + currency;
      const subtitle = card.querySelector(".muted");
      if (subtitle) subtitle.firstChild.textContent = "الرصيد الفعلي المسجل بعملة " + currency + " · ";
      if (localNode) {
        if (currency === "USD") {
          const fxResponse = await fetch(URL + "/rest/v1/rpc/aqx_wallet_my_fx_quote", {
            method: "POST", headers, body: JSON.stringify({ p_quote_currency: local.currency }), cache: "no-store", credentials: "omit"
          });
          const fx = fxResponse.ok ? await fxResponse.json() : null;
          localNode.textContent = fx?.ok && Number(fx.rate) > 0
            ? "يعادل " + new Intl.NumberFormat(local.lang, { style: "currency", currency: local.currency }).format(balance * Number(fx.rate)) + " · " + local.country
            : "سعر التحويل إلى " + local.currency + " غير متاح حاليًا";
        } else {
          localNode.textContent = "العملة المحلية " + local.currency + " · " + local.country + " — لا يوجد سعر صرف معتمد لعملة " + currency;
        }
      }
      const muted = card.querySelectorAll(".muted");
      if (muted[1]) muted[1].remove();
      const oldHistory = card.querySelector(".wallet-live-history");
      if (oldHistory) oldHistory.remove();
      const historyWrap = document.createElement("div");
      historyWrap.className = "wallet-live-history";
      const heading = document.createElement("h4");
      heading.textContent = "آخر المعاملات الفعلية";
      historyWrap.appendChild(heading);
      const historyResponse = await fetch(URL + "/rest/v1/rpc/aqx_wallet_my_history", {
        method: "POST", headers, body: JSON.stringify({ p_limit: 5 }), cache: "no-store", credentials: "omit"
      });
      const history = historyResponse.ok ? await historyResponse.json() : [];
      const usdHistory = Array.isArray(history) ? history.filter(item => item.currency === "USD") : [];
      if (!usdHistory.length) {
        const empty = document.createElement("p");
        empty.textContent = "لا توجد معاملات مسجلة في السجل المتاح.";
        historyWrap.appendChild(empty);
      } else {
        const labels = { credit:"إيداع", debit:"خصم", transfer_in:"تحويل وارد", transfer_out:"تحويل صادر", hold:"مبلغ معلّق", release:"تحرير مبلغ" };
        usdHistory.forEach(item => {
          const row = document.createElement("p");
          const amount = new Intl.NumberFormat(local.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(item.amount || 0));
          const date = item.created_at ? new Date(item.created_at).toLocaleString(local.lang) : "";
          row.textContent = (labels[item.direction] || item.direction || "عملية") + " · " + amount + " " + (item.currency || currency) + " · " + (item.status || "غير محدد") + " · " + date;
          historyWrap.appendChild(row);
        });
      }
      card.appendChild(historyWrap);
      const chart = card.querySelector(".chart");
      const tabs = card.querySelector(".tabs");
      if (chart && tabs) {
        const periods = ["daily", "weekly", "monthly", "yearly"];
        const buttons = Array.from(tabs.querySelectorAll("button"));
        const renderChart = async period => {
          const chartResponse = await fetch(URL + "/rest/v1/rpc/aqx_wallet_my_chart", {
            method: "POST", headers, body: JSON.stringify({ p_period: period }), cache: "no-store", credentials: "omit"
          });
          if (!chartResponse.ok) throw new Error("wallet_chart_unavailable");
          const chartData = await chartResponse.json();
          const points = Array.isArray(chartData.points) ? chartData.points : [];
          const bars = Array.from(chart.querySelectorAll("i"));
          const values = points.map(point => Math.abs(Number(point.amount) || 0));
          const max = Math.max(0, ...values);
          bars.forEach((bar, index) => {
            const pointIndex = bars.length <= 1 ? 0 : Math.round(index * (points.length - 1) / (bars.length - 1));
            const value = values[pointIndex] || 0;
            bar.style.height = (max > 0 ? Math.max(5, value / max * 100) : 5) + "%";
            bar.title = points[pointIndex] ? new Intl.NumberFormat(local.lang, { maximumFractionDigits: 2 }).format(Number(points[pointIndex].amount || 0)) + " USD" : "0 USD";
          });
          buttons.forEach((button, index) => button.classList.toggle("on", periods[index] === period));
          chart.setAttribute("aria-label", "نشاط المحفظة بالدولار " + period);
        };
        buttons.forEach((button, index) => {
          button.type = "button";
          button.addEventListener("click", () => renderChart(periods[index]).catch(error => console.warn("AQX wallet chart:", error)));
        });
        renderChart("daily").catch(error => console.warn("AQX wallet chart:", error));
      }
      const actionButton = card.querySelector('[data-a="money"]');
      if (actionButton) actionButton.textContent = "فتح واجهة المحفظة";
    } catch (error) {
      console.warn("AQX dashboard wallet:", error);
      if (amountNode) amountNode.textContent = "غير متاح";
      if (localNode) localNode.textContent = "تعذر تحميل الرصيد الفعلي من المحفظة.";
      const actionButton = card.querySelector('[data-a="money"]');
      if (actionButton) actionButton.textContent = "فتح المحفظة";
    }
  }
  (async () => {
    try {
      if (!window.supabase?.createClient) throw new Error("تعذر تحميل خدمة التحقق.");
      const client = window.supabase.createClient(URL, KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
      });
      const { data: { session }, error } = await client.auth.getSession();
      if (error || !session?.access_token) { location.replace(login()); return; }
      const aqxSession = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "";
      if (aqxSession.length < 20) { location.replace(login()); return; }
      const response = await fetch(API + "/v1/session/check", {
        method: "POST",
        headers: { apikey: KEY, Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json", "x-aqx-session": aqxSession },
        body: "{}", cache: "no-store", credentials: "omit"
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.valid !== true) { location.replace(login()); return; }
      let lastCentralTouch = Date.now();
      let centralTouchBusy = false;
      async function touchCentralSession() {
        if (centralTouchBusy || Date.now() - lastCentralTouch < 240000) return;
        centralTouchBusy = true;
        try {
          const { data: { session: currentSession }, error: sessionError } = await client.auth.getSession();
          if (sessionError || !currentSession?.access_token) { location.replace(login()); return; }
          const currentToken = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "";
          const touchResponse = await fetch(API + "/v1/session/check", {
            method: "POST",
            headers: { apikey: KEY, Authorization: "Bearer " + currentSession.access_token,
              "Content-Type": "application/json", "x-aqx-session": currentToken },
            body: "{}", cache: "no-store", credentials: "omit"
          });
          const touchResult = await touchResponse.json().catch(() => ({}));
          if (!touchResponse.ok || touchResult.valid !== true) { location.replace(login()); return; }
          lastCentralTouch = Date.now();
        } catch (touchError) {
          console.warn("AQX central session touch failed:", touchError);
        } finally {
          centralTouchBusy = false;
        }
      }
      ["pointerdown", "keydown", "touchstart", "scroll"].forEach(name =>
        document.addEventListener(name, touchCentralSession, { passive: true })
      );
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") touchCentralSession();
      });
      await loadWalletCard(session, aqxSession);
      document.addEventListener("click", event => {
        const button = event.target.closest('.wal.money [data-a="money"]');
        if (!button) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        location.href = "wallet.html";
      }, true);
      document.documentElement.classList.remove("aqx-session-pending");
    } catch (error) {
      console.error("AQX central session guard:", error);
      fail("تعذر الاتصال بمحرك الهوية أو المحفظة للتحقق من الجلسة والرصيد. لم نعرض أرقامًا تجريبية.");
    }
  })();
})();