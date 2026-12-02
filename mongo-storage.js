(function () {
  const DEFAULT_API_BASE = "https://table-3-spmr.onrender.com/api/schedule";
  const DEFAULT_ASHGHAL_JSON_BASE = "https://table-3-spmr.onrender.com/api/ashghal-json";
  const DEFAULT_DOC_ID = "main_school_2026_2027";

  const state = {
    apiUrl: DEFAULT_API_BASE,
    ashghalJsonUrl: DEFAULT_ASHGHAL_JSON_BASE,
    docId: DEFAULT_DOC_ID,
    gridKey: "school_base_grid_edits_v1",
    overridesKey: "school_ashghal_overrides_v1"
  };

  let pushTimer = null;
  let stateGetter = null;
  let notifyCallback = null;
  let lastSavedJsonSnapshot = "";

  function setStatusBadge(mode, label) {
    const badge = document.getElementById("cloud-status-badge");
    if (!badge) return;
    badge.className = "cloud-status-pill" + (mode ? " " + mode : "");
    badge.textContent = label;
  }

  function normalizeBaseUrl(url, fallback) {
    const raw = (url || fallback || "").trim().replace(/\/+$/, "");
    if (!raw) return "";
    // If someone passed /api/schedule/some_id, keep /api/schedule
    return raw;
  }

  function getScheduleEndpoint() {
    const base = normalizeBaseUrl(state.apiUrl || window.MONGO_API_URL, DEFAULT_API_BASE);
    const docId = encodeURIComponent((state.docId || window.MONGO_DOC_ID || DEFAULT_DOC_ID).trim());
    return `${base}/${docId}`;
  }

  function getAshghalJsonEndpoint() {
    const base = normalizeBaseUrl(state.ashghalJsonUrl || window.MONGO_ASHGHAL_JSON_URL, DEFAULT_ASHGHAL_JSON_BASE);
    const docId = encodeURIComponent((state.docId || window.MONGO_DOC_ID || DEFAULT_DOC_ID).trim());
    return `${base}/${docId}`;
  }

  function buildAshghalJsonDocument(overridesObj, docIdValue) {
    const cleanOverrides = overridesObj && typeof overridesObj === "object" ? overridesObj : {};
    const list = Object.values(cleanOverrides);
    return {
      docId: docIdValue,
      exportedAt: new Date().toISOString(),
      fileName: `ashghal_${docIdValue}.json`,
      overridesCount: list.length,
      overrides: list,
      overridesMap: cleanOverrides
    };
  }

  window.MongoStorage = {
    init(opts = {}) {
      if (opts.apiUrl) state.apiUrl = opts.apiUrl;
      if (opts.ashghalJsonUrl) state.ashghalJsonUrl = opts.ashghalJsonUrl;
      if (opts.docId) state.docId = opts.docId;
      if (opts.gridKey) state.gridKey = opts.gridKey;
      if (opts.overridesKey) state.overridesKey = opts.overridesKey;

      window.MONGO_API_URL = state.apiUrl;
      window.MONGO_DOC_ID = state.docId;

      setStatusBadge("connected", "🍃 متصل بـ MongoDB (JSON تلقائي)");
    },

    isConfigured() {
      return Boolean(normalizeBaseUrl(state.apiUrl || window.MONGO_API_URL, DEFAULT_API_BASE));
    },

    saveLocal(gridKey, overridesKey, grid, overrides) {
      const gKey = gridKey || state.gridKey;
      const oKey = overridesKey || state.overridesKey;
      try {
        if (gKey && grid !== undefined) {
          localStorage.setItem(gKey, JSON.stringify(grid));
        }
        if (oKey && overrides !== undefined) {
          localStorage.setItem(oKey, JSON.stringify(overrides));
        }
      } catch (e) {}
    },

    loadLocal(gridKey, overridesKey) {
      const gKey = gridKey || state.gridKey;
      const oKey = overridesKey || state.overridesKey;
      let grid = null;
      let overrides = null;
      try {
        const rawGrid = localStorage.getItem(gKey);
        if (rawGrid) grid = JSON.parse(rawGrid);
      } catch (e) {}
      try {
        const rawOv = localStorage.getItem(oKey);
        if (rawOv) overrides = JSON.parse(rawOv);
      } catch (e) {}
      return { grid, overrides };
    },

    async pullState(silent = false, onNotify = null) {
      const endpoint = getScheduleEndpoint();
      if (!endpoint) return { ok: false, data: null };

      try {
        setStatusBadge("syncing", "⏳ جارٍ تحميل الأشغال من MongoDB...");
        const res = await fetch(endpoint, {
          method: "GET",
          cache: "no-store"
        });
        const json = await res.json();
        if (!res.ok || json.ok === false) {
          throw new Error(json.error || json.message || `HTTP ${res.status}`);
        }

        const remoteData = json.data || null;
        if (remoteData) {
          this.saveLocal(state.gridKey, state.overridesKey, remoteData.grid, remoteData.overrides || {});
        }
        setStatusBadge("connected", "🍃 محفوظ على MongoDB (JSON)");
        return { ok: true, data: remoteData };
      } catch (err) {
        setStatusBadge("error", "⚠️ تعذر المزامنة مع MongoDB");
        if (!silent && typeof onNotify === "function") {
          onNotify("تعذر جلب البيانات من MongoDB: " + err.message);
        }
        return { ok: false, error: err.message, data: null };
      }
    },

    async pushNow(payload, onNotify = null) {
      const endpoint = getScheduleEndpoint();
      const ashghalEndpoint = getAshghalJsonEndpoint();
      const notify = onNotify || notifyCallback;
      const docIdValue = (state.docId || window.MONGO_DOC_ID || DEFAULT_DOC_ID).trim();

      if (!endpoint) {
        return { ok: false, error: "Missing API endpoint" };
      }

      const overridesObj = payload && payload.overrides && typeof payload.overrides === "object"
        ? payload.overrides
        : {};
      const gridObj = payload && payload.grid !== undefined ? payload.grid : undefined;
      const ashghalJsonDoc = buildAshghalJsonDocument(overridesObj, docIdValue);
      const snapshotStr = JSON.stringify({ docId: docIdValue, overrides: overridesObj, grid: gridObj });

      try {
        setStatusBadge("syncing", "⏳ جارٍ حفظ ملف JSON على MongoDB...");

        const bodyPayload = {
          docId: docIdValue,
          updatedAt: ashghalJsonDoc.exportedAt,
          overrides: overridesObj,
          ashghalJson: ashghalJsonDoc
        };
        if (gridObj !== undefined) {
          bodyPayload.grid = gridObj;
        }

        const res = await fetch(endpoint, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyPayload)
        });
        const json = await res.json();
        if (!res.ok || json.ok === false) {
          throw new Error(json.error || json.message || `HTTP ${res.status}`);
        }

        // Also ensure dedicated ashghal JSON document is upserted on backend
        if (ashghalEndpoint) {
          fetch(ashghalEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(ashghalJsonDoc)
          }).catch(() => {});
        }

        lastSavedJsonSnapshot = snapshotStr;
        setStatusBadge("connected", `🍃 محفوظ JSON على MongoDB (${ashghalJsonDoc.overridesCount})`);
        return { ok: true, ashghalJson: ashghalJsonDoc };
      } catch (err) {
        setStatusBadge("error", "⚠️ فشل الحفظ على MongoDB");
        if (typeof notify === "function") {
          notify("تعذر الحفظ على MongoDB: " + err.message);
        }
        return { ok: false, error: err.message };
      }
    },

    scheduleAutoPush(getter, onNotify = null) {
      stateGetter = getter;
      if (onNotify) notifyCallback = onNotify;
      if (typeof stateGetter === "function") {
        const current = stateGetter();
        this.saveLocal(state.gridKey, state.overridesKey, current.grid, current.overrides);
      }
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => {
        if (typeof stateGetter === "function") {
          this.pushNow(stateGetter(), notifyCallback);
        }
      }, 250);
    },

    flushOnExit() {
      if (typeof stateGetter !== "function") return;
      const current = stateGetter();
      const docIdValue = (state.docId || window.MONGO_DOC_ID || DEFAULT_DOC_ID).trim();
      const overridesObj = current.overrides || {};
      const ashghalJsonDoc = buildAshghalJsonDocument(overridesObj, docIdValue);
      const snapshotStr = JSON.stringify({ docId: docIdValue, overrides: overridesObj, grid: current.grid });
      if (snapshotStr === lastSavedJsonSnapshot) return;

      const endpoint = getScheduleEndpoint();
      if (!endpoint || !navigator.sendBeacon) return;

      try {
        const blob = new Blob(
          [
            JSON.stringify({
              docId: docIdValue,
              updatedAt: ashghalJsonDoc.exportedAt,
              grid: current.grid,
              overrides: overridesObj,
              ashghalJson: ashghalJsonDoc
            })
          ],
          { type: "application/json" }
        );
        navigator.sendBeacon(endpoint, blob);
      } catch (e) {}
    }
  };

  window.addEventListener("beforeunload", () => {
    window.MongoStorage.flushOnExit();
  });
})();
