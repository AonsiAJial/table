/**
 * mongo-storage.js
 * وحدة مستقلة لإدارة حفظ ومزامنة بيانات الجداول المدرسية وحصص الأشغال مع MongoDB (عبر API) + التخزين المحلي (localStorage)
 * مربوطة بملف index.html
 */

(function (global) {
  "use strict";

  const CONFIG_STORAGE_KEY = "school_mongo_sync_config_v1";
  const DEFAULT_DOC_ID = "main_school_2026_2027";

  const MongoStorage = {
    config: {
      apiUrl: "",
      docId: DEFAULT_DOC_ID,
      autoSync: true,
      lastSyncedAt: null
    },

    _syncTimer: null,
    _isSyncing: false,

    /**
     * تهيئة الإعدادات من localStorage
     */
    init() {
      try {
        const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.config = {
            apiUrl: (parsed.apiUrl || "").trim(),
            docId: (parsed.docId || DEFAULT_DOC_ID).trim() || DEFAULT_DOC_ID,
            autoSync: parsed.autoSync !== false,
            lastSyncedAt: parsed.lastSyncedAt || null
          };
        }
      } catch (e) {
        console.warn("MongoStorage: تعذر قراءة الإعدادات المحلية", e);
      }
      this.updateStatusUI();
      return this.config;
    },

    /**
     * حفظ إعدادات الربط محلياً
     */
    saveConfig({ apiUrl, docId, autoSync }) {
      this.config.apiUrl = (apiUrl || "").trim();
      this.config.docId = (docId || DEFAULT_DOC_ID).trim() || DEFAULT_DOC_ID;
      this.config.autoSync = Boolean(autoSync);
      try {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(this.config));
      } catch (e) {
        console.warn("MongoStorage: تعذر حفظ الإعدادات", e);
      }
      this.updateStatusUI();
    },

    isConfigured() {
      return Boolean(this.config.apiUrl && this.config.apiUrl.startsWith("http"));
    },

    /**
     * تحديث شارة حالة الاتصال في الواجهة
     */
    updateStatusUI(state = null, customText = null) {
      const badge = document.getElementById("cloud-status-badge");
      const infoBox = document.getElementById("mongo-last-sync-info");

      if (infoBox) {
        if (this.config.lastSyncedAt) {
          const dt = new Date(this.config.lastSyncedAt);
          infoBox.textContent = `آخر مزامنة ناجحة: ${dt.toLocaleString("ar-JO")}`;
        } else {
          infoBox.textContent = "آخر مزامنة: لم تتم المزامنة بعد";
        }
      }

      if (!badge) return;

      badge.classList.remove("connected", "syncing", "error");

      if (state === "syncing") {
        badge.classList.add("syncing");
        badge.textContent = customText || "⏳ جاري المزامنة مع MongoDB...";
        return;
      }

      if (state === "error") {
        badge.classList.add("error");
        badge.textContent = customText || "⚠️ تعذر الاتصال بـ MongoDB (محفوظ محلياً)";
        return;
      }

      if (this.isConfigured()) {
        badge.classList.add("connected");
        badge.textContent = customText || "☁️ متصل بـ MongoDB";
      } else {
        badge.textContent = "💾 محلي فقط (اضغط لربط MongoDB)";
      }
    },

    /**
     * حفظ محلي فوري للجدول والأشغال
     */
    saveLocal(gridKey, overridesKey, gridData, overridesData) {
      try {
        localStorage.setItem(gridKey, JSON.stringify(gridData));
        localStorage.setItem(overridesKey, JSON.stringify(overridesData));
      } catch (e) {
        console.warn("MongoStorage: خطأ في التخزين المحلي", e);
      }
    },

    /**
     * جدولة رفع البيانات تلقائياً إلى MongoDB بعد التعديل (Debounce 700ms)
     */
    scheduleAutoPush(getPayloadFn, onStatusCallback) {
      if (!this.isConfigured() || !this.config.autoSync) return;
      clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(() => {
        const payload = getPayloadFn();
        this.pushState(payload.grid, payload.overrides, false, onStatusCallback);
      }, 700);
    },

    /**
     * إرسال البيانات (الجدول المعدّل + حصص الأشغال) إلى MongoDB عبر API
     */
    async pushState(grid, overrides, manual = false, notifyFn = null) {
      if (!this.isConfigured()) {
        if (manual && notifyFn) {
          notifyFn("⚠️ يرجى إدخال رابط الـ API الخاص بـ MongoDB أولاً");
        }
        return { ok: false, reason: "not_configured" };
      }

      if (this._isSyncing) return { ok: false, reason: "busy" };
      this._isSyncing = true;
      this.updateStatusUI("syncing", "⬆️ جاري الحفظ في MongoDB...");

      try {
        const response = await fetch(this.config.apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            docId: this.config.docId,
            grid,
            overrides
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();
        if (!result.ok) {
          throw new Error(result.error || "Unknown API error");
        }

        this.config.lastSyncedAt = result.updatedAt || new Date().toISOString();
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(this.config));

        this._isSyncing = false;
        this.updateStatusUI("connected", "☁️ تم الحفظ في MongoDB");
        if (manual && notifyFn) {
          notifyFn("✅ تم حفظ جميع الجداول وحصص الأشغال في MongoDB بنجاح");
        }
        return { ok: true, updatedAt: this.config.lastSyncedAt };
      } catch (err) {
        console.error("MongoStorage pushState error:", err);
        this._isSyncing = false;
        this.updateStatusUI("error");
        if (manual && notifyFn) {
          notifyFn("❌ فشل الحفظ في MongoDB — البيانات محفوظة محلياً على جهازك");
        }
        return { ok: false, error: err.message };
      }
    },

    /**
     * جلب أحدث حالة محفوظة من MongoDB وتطبيقها على الواجهة
     */
    async pullState(manual = false, notifyFn = null) {
      if (!this.isConfigured()) {
        if (manual && notifyFn) {
          notifyFn("mongodb+srv://thaherdfg_db_user:<A123456789>@cluster0.tndqbrj.mongodb.net/?compressors=zlib");
        }
        return { ok: false, reason: "not_configured" };
      }

      this.updateStatusUI("syncing", "⬇️ جاري جلب البيانات من MongoDB...");

      try {
        const separator = this.config.apiUrl.includes("?") ? "&" : "?";
        const url = `${this.config.apiUrl}${separator}docId=${encodeURIComponent(this.config.docId)}`;

        const response = await fetch(url, {
          method: "GET",
          headers: {
            "Accept": "application/json"
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();
        if (!result.ok) {
          throw new Error(result.error || "Unknown API error");
        }

        if (result.data && result.data.updatedAt) {
          this.config.lastSyncedAt = result.data.updatedAt;
          localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(this.config));
        }

        this.updateStatusUI("connected", "☁️ متزامن مع MongoDB");
        if (manual && notifyFn) {
          notifyFn(
            result.data
              ? "✅ تم تحديث الجداول وحصص الأشغال من MongoDB"
              : "ℹ️ لا توجد بيانات سابقة محفوظة لهذا المعرّف في MongoDB"
          );
        }
        return { ok: true, data: result.data };
      } catch (err) {
        console.error("MongoStorage pullState error:", err);
        this.updateStatusUI("error");
        if (manual && notifyFn) {
          notifyFn("❌ تعذر جلب البيانات من MongoDB — يتم استخدام النسخة المحلية");
        }
        return { ok: false, error: err.message };
      }
    }
  };

  global.MongoStorage = MongoStorage;
})(window);
