(function (global) {
  const CONFIG_KEY = "school_mongo_github_auto_config_v1";
  const DEFAULT_MONGO_URI = 'mongodb+srv://thaherdfg_db_user:<db_password>@cluster0.tndqbrj.mongodb.net/';

  const DEFAULT_CONFIG = {
    mongoUri: DEFAULT_MONGO_URI,
    apiUrl: "",
    docId: "main_school_2026_2027",
    github: {
      owner: "",
      repo: "",
      branch: "main",
      path: "data/school_schedule_state.json",
      token: ""
    },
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
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          mongoUri: DEFAULT_MONGO_URI,
          github: { ...DEFAULT_CONFIG.github, ...(parsed.github || {}) },
          autoSync: true
        };
      }
    } catch (e) {}
    return { ...DEFAULT_CONFIG, github: { ...DEFAULT_CONFIG.github } };
  }

  function persistConfig() {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch (e) {}
  }

  function isApiConfigured() {
    return Boolean(config.apiUrl && config.apiUrl.trim().length > 0);
  }

  function isGitHubConfigured() {
    const gh = config.github || {};
    return Boolean(gh.owner && gh.repo && gh.path && gh.token);
  }

  function isConfigured() {
    return isApiConfigured() || isGitHubConfigured();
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
      setBadgeState("", "🍃 حفظ محلي (اربط API الخادم أو GitHub للحفظ في MongoDB)");
      return;
    }
    if (isSyncing) {
      setBadgeState("syncing", "🔄 جاري الحفظ التلقائي إلى MongoDB...");
      return;
    }
    const timeLabel = config.lastSyncAt
      ? new Date(config.lastSyncAt).toLocaleTimeString("ar-JO", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      : "";
    const targetLabel = isApiConfigured() ? "MongoDB" : "GitHub + MongoDB";
    setBadgeState(
      "connected",
      timeLabel ? `☁️ حفظ تلقائي نشط (${targetLabel} • ${timeLabel})` : `☁️ حفظ تلقائي نشط (${targetLabel})`
    );
  }

  function saveLocal(gridKey, overridesKey, grid, overrides) {
    try {
      localStorage.setItem(gridKey, JSON.stringify(grid));
      localStorage.setItem(overridesKey, JSON.stringify(overrides));
    } catch (e) {}
  }

  function encodeBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function decodeBase64Utf8(base64Str) {
    const clean = (base64Str || "").replace(/\n/g, "");
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  async function pushToApi(payload) {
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
        throw new Error(`API HTTP ${fallbackResp.status}`);
      }
    }
  }

  async function pullFromApi() {
    const endpoint = getEndpointUrl();
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { "Accept": "application/json" }
    });
    if (!response.ok) {
      throw new Error(`API HTTP ${response.status}`);
    }
    const rawJson = await response.json();
    return (rawJson && rawJson.data && typeof rawJson.data === "object") ? rawJson.data : rawJson;
  }

  async function pushToGitHubFile(payload) {
    const gh = config.github;
    const cleanPath = gh.path.replace(/^\/+/, "");
    const apiBase = `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/contents/${cleanPath}`;
    const refQuery = gh.branch ? `?ref=${encodeURIComponent(gh.branch)}` : "";

    let sha = undefined;
    const existingResp = await fetch(`${apiBase}${refQuery}`, {
      headers: {
        "Authorization": `Bearer ${gh.token}`,
        "Accept": "application/vnd.github+json"
      }
    });
    if (existingResp.ok) {
      const existingData = await existingResp.json();
      sha = existingData.sha;
    }

    const putResp = await fetch(apiBase, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${gh.token}`,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: `Auto-sync schedule & ashghal (${payload.updatedAt})`,
        content: encodeBase64Utf8(JSON.stringify(payload, null, 2)),
        branch: gh.branch || "main",
        ...(sha ? { sha } : {})
      })
    });

    if (!putResp.ok) {
      throw new Error(`GitHub HTTP ${putResp.status}`);
    }
  }

  async function pullFromGitHubFile() {
    const gh = config.github;
    const cleanPath = gh.path.replace(/^\/+/, "");
    const refQuery = gh.branch ? `?ref=${encodeURIComponent(gh.branch)}` : "";
    const url = `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/contents/${cleanPath}${refQuery}`;

    const resp = await fetch(url, {
      headers: {
        "Authorization": `Bearer ${gh.token}`,
        "Accept": "application/vnd.github+json"
      }
    });
    if (resp.status === 404) return null;
    if (!resp.ok) throw new Error(`GitHub GET HTTP ${resp.status}`);

    const fileJson = await resp.json();
    if (!fileJson || !fileJson.content) return null;
    const decodedText = decodeBase64Utf8(fileJson.content);
    return JSON.parse(decodedText);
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
      if (isApiConfigured()) {
        await pushToApi(payload);
      }
      if (isGitHubConfigured()) {
        await pushToGitHubFile(payload);
      }

      config.lastSyncAt = new Date().toISOString();
      persistConfig();
      isSyncing = false;
      updateStatusUI();

      if (!silent && typeof onToast === "function") {
        onToast("✅ تم الحفظ التلقائي بنجاح");
      }

      if (hasPendingPush && lastStateProvider) {
        const nextState = lastStateProvider();
        pushState(nextState.grid, nextState.overrides, true, lastToastFn);
      }

      return { ok: true };
    } catch (err) {
      isSyncing = false;
      setBadgeState("error", "⚠️ تعذر الحفظ التلقائي — محفوظ محلياً");
      if (!silent && typeof onToast === "function") {
        onToast("⚠️ تعذر الحفظ السحابي — تم الحفظ محلياً");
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
      let doc = null;
      if (isApiConfigured()) {
        doc = await pullFromApi();
      }
      if ((!doc || (!doc.grid && !doc.overrides)) && isGitHubConfigured()) {
        doc = await pullFromGitHubFile();
      }

      config.lastSyncAt = new Date().toISOString();
      persistConfig();
      isSyncing = false;
      updateStatusUI();

      if (doc && (doc.grid || doc.overrides)) {
        if (!silent && typeof onToast === "function") {
          onToast("✅ تمت مزامنة أحدث التعديلات");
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
      setBadgeState("error", "⚠️ تعذر الجلب التلقائي");
      if (!silent && typeof onToast === "function") {
        onToast("⚠️ تعذر جلب البيانات السحابية");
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
    if (options.github && typeof options.github === "object") {
      config.github = { ...config.github, ...options.github };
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
    isApiConfigured,
    isGitHubConfigured,
    updateStatusUI,
    saveLocal,
    pushState,
    pullState,
    scheduleAutoPush
  };
})(window);
