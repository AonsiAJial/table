(function (global) {
  const CONFIG_KEY = "school_mongo_auto_config_v1";
  const DEFAULT_MONGO_URI = "mongodb+srv://thaherdfg_db_user:A123456789@cluster0.tndqbrj.mongodb.net/";

  const DEFAULT_CONFIG = {
    mongoUri: DEFAULT_MONGO_URI,
    apiUrl: "",
    docId: "main_school_2026_2027",
    autoSync: true,
    lastSyncAt: null
  };

  let config = loadConfig();
  let syncTimer = null;
  let isSyncing = false;
  let hasPendingPush = false;
  let lastStateProvider = null;
  let lastToastFn = null;

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (raw) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(raw), mongoUri: DEFAULT_MONGO_URI, autoSync: true };
      }
    } catch (e) {}
    return { ...DEFAULT_CONFIG };
  }

  function persistConfig() {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch (e) {}
  }

  function isConfigured() {
    return Boolean(config.apiUrl && config.apiUrl.trim().length > 0);
  }

  function getEndpointUrl() {
    const base = (config.apiUrl || "").trim().replace(/\/+$/, "");
    const docId = encodeURIComponent((config.docId || "main_school_2026_2027").trim());
    if (!base) return "";
    if (base.includes("{docId}")) {
      return base.replace("{docId}", docId);
    }
    if (base.includes("?")) {
      return `${base}&docId=${docId}`;
    }
    return `${base}/${docId}`;
  }

  function setBadgeState(state, text) {
    const badge = document.getElementById("cloud-status-badge");
    if (!badge) return;
    badge.classList.remove("connected", "syncing", "error");
    if (state) badge.classList.add(state);
    badge.textContent = text;
  }

  function updateStatusUI() {
    if (!isConfigured()) {
      setBadgeState("", "🍃 حفظ محلي (رابط Mongo جاهز — عيّن API للاتصال المباشر)");
      return;
    }
    if (isSyncing) {
      setBadgeState("syncing", "🔄 جاري الحفظ التلقائي في MongoDB...");
      return;
    }
    const timeLabel = config.lastSyncAt
      ? new Date(config.lastSyncAt).toLocaleTimeString("ar-JO", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      : "";
    setBadgeState(
      "connected",
      timeLabel ? `☁️ MongoDB نشط تلقائياً (${timeLabel})` : "☁️ MongoDB نشط تلقائياً"
    );
  }

  function saveLocal(gridKey, overridesKey, grid, overrides) {
    try {
      localStorage.setItem(gridKey, JSON.stringify(grid));
      localStorage.setItem(overridesKey, JSON.stringify(overrides));
    } catch (e) {}
  }

  async function pushState(grid, overrides, silent = true, onToast = null) {
    if (!isConfigured()) {
      updateStatusUI();
      return { ok: false, reason: "not_configured" };
    }
    if (isSyncing) {
      hasPendingPush = true;
      return { ok: false, reason: "busy" };
    }

    isSyncing = true;
    hasPendingPush = false;
    updateStatusUI();

    const payload = {
      docId: (config.docId || "main_school_2026_2027").trim(),
      mongoUri: config.mongoUri,
      updatedAt: new Date().toISOString(),
      grid,
      overrides
    };

    try {
      const endpoint = getEndpointUrl();
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const fallbackResp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!fallbackResp.ok) {
          throw new Error(`HTTP ${fallbackResp.status}`);
        }
      }

      config.lastSyncAt = new Date().toISOString();
      persistConfig();
      isSyncing = false;
      updateStatusUI();

      if (!silent && typeof onToast === "function") {
        onToast("✅ تم الحفظ التلقائي في MongoDB");
      }

      if (hasPendingPush && lastStateProvider) {
        const nextState = lastStateProvider();
        pushState(nextState.grid, nextState.overrides, true, lastToastFn);
      }

      return { ok: true };
    } catch (err) {
      isSyncing = false;
      setBadgeState("error", "⚠️ تعذر الحفظ في MongoDB");
      if (!silent && typeof onToast === "function") {
        onToast("⚠️ فشل الحفظ التلقائي في MongoDB — تم الحفظ محلياً");
      }
      return { ok: false, error: err };
    }
  }

  async function pullState(silent = true, onToast = null) {
    if (!isConfigured()) {
      updateStatusUI();
      return { ok: false, reason: "not_configured" };
    }

    isSyncing = true;
    updateStatusUI();

    try {
      const endpoint = getEndpointUrl();
      const response = await fetch(endpoint, {
        method: "GET",
        headers: { "Accept": "application/json" }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const rawJson = await response.json();
      const doc = (rawJson && rawJson.data && typeof rawJson.data === "object")
        ? rawJson.data
        : rawJson;

      config.lastSyncAt = new Date().toISOString();
      persistConfig();
      isSyncing = false;
      updateStatusUI();

      if (doc && (doc.grid || doc.overrides)) {
        if (!silent && typeof onToast === "function") {
          onToast("✅ تمت مزامنة البيانات من MongoDB");
        }
        return {
          ok: true,
          data: {
            grid: doc.grid || null,
            overrides: doc.overrides || null
          }
        };
      }

      return { ok: true, data: null };
    } catch (err) {
      isSyncing = false;
      setBadgeState("error", "⚠️ تعذر الجلب من MongoDB");
      if (!silent && typeof onToast === "function") {
        onToast("⚠️ تعذر جلب البيانات من MongoDB");
      }
      return { ok: false, error: err };
    }
  }

  function scheduleAutoPush(stateProvider, onToast = null, delayMs = 450) {
    lastStateProvider = stateProvider;
    lastToastFn = onToast;
    if (!isConfigured()) {
      updateStatusUI();
      return;
    }
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      const currentState = stateProvider();
      pushState(currentState.grid, currentState.overrides, true, onToast);
    }, delayMs);
  }

  function init(options = {}) {
    if (typeof options.mongoUri === "string" && options.mongoUri.trim()) {
      config.mongoUri = options.mongoUri.trim();
    }
    if (typeof options.apiUrl === "string" && options.apiUrl.trim()) {
      config.apiUrl = options.apiUrl.trim();
    }
    if (typeof options.docId === "string" && options.docId.trim()) {
      config.docId = options.docId.trim();
    }
    config.autoSync = true;
    persistConfig();
    updateStatusUI();
  }

  global.MongoStorage = {
    get config() { return config; },
    DEFAULT_MONGO_URI,
    init,
    isConfigured,
    updateStatusUI,
    saveLocal,
    pushState,
    pullState,
    scheduleAutoPush
  };
})(window);
