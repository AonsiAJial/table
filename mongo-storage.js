(function () {
  const config = {
    apiUrl: "",
    docId: "main_school_2026_2027"
  };

  let pushTimer = null;
  let getStateFn = null;
  let notifyFn = null;

  function setStatus(state, text) {
    const badge = document.getElementById("cloud-status-badge");
    if (!badge) return;
    badge.className = "cloud-status-pill" + (state ? " " + state : "");
    badge.textContent = text;
  }

  function getEndpoint() {
    const base = (config.apiUrl || window.MONGO_API_URL || "").trim().replace(/\/+$/, "");
    const docId = encodeURIComponent(config.docId || window.MONGO_DOC_ID || "main_school_2026_2027");
    if (!base) return "";
    return `${base}/${docId}`;
  }

  window.MongoStorage = {
    init(opts = {}) {
      if (opts.apiUrl) config.apiUrl = opts.apiUrl;
      if (opts.docId) config.docId = opts.docId;
      setStatus(this.isConfigured() ? "connected" : "", this.isConfigured() ? "🍃 متصل بـ MongoDB" : "🍃 حفظ محلي");
    },

    isConfigured() {
      return Boolean((config.apiUrl || window.MONGO_API_URL || "").trim());
    },

    saveLocal(gridKey, overridesKey, grid, overrides) {
      try {
        if (gridKey && grid) localStorage.setItem(gridKey, JSON.stringify(grid));
        if (overridesKey && overrides) localStorage.setItem(overridesKey, JSON.stringify(overrides));
      } catch (e) {}
    },

    async pullState(silent = false, onNotify = null) {
      const url = getEndpoint();
      if (!url) return { ok: false };
      try {
        setStatus("syncing", "⏳ جارٍ الجلب من MongoDB...");
        const res = await fetch(url, { method: "GET" });
        const json = await res.json();
        if (!res.ok || json.ok === false) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        setStatus("connected", "🍃 متصل بـ MongoDB");
        return { ok: true, data: json.data || null };
      } catch (err) {
        setStatus("error", "⚠️ تعذر الاتصال بـ MongoDB");
        if (!silent && typeof onNotify === "function") {
          onNotify("تعذر جلب البيانات من MongoDB: " + err.message);
        }
        return { ok: false, error: err.message };
      }
    },

    async pushNow(payload) {
      const url = getEndpoint();
      if (!url) return { ok: false };
      try {
        setStatus("syncing", "⏳ جارٍ الحفظ على MongoDB...");
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            docId: config.docId || window.MONGO_DOC_ID || "main_school_2026_2027",
            grid: payload.grid,
            overrides: payload.overrides,
            updatedAt: new Date().toISOString()
          })
        });
        const json = await res.json();
        if (!res.ok || json.ok === false) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        setStatus("connected", "🍃 محفوظ على MongoDB");
        return { ok: true };
      } catch (err) {
        setStatus("error", "⚠️ فشل الحفظ على MongoDB");
        if (typeof notifyFn === "function") {
          notifyFn("فشل الحفظ على MongoDB: " + err.message);
        }
        return { ok: false, error: err.message };
      }
    },

    scheduleAutoPush(stateGetter, onNotify) {
      getStateFn = stateGetter;
      if (onNotify) notifyFn = onNotify;
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => {
        if (typeof getStateFn === "function") {
          this.pushNow(getStateFn());
        }
      }, 400);
    }
  };
})();
