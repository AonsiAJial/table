/**
 * walkie-talkie.js
 * نظام اتصال لاسلكي فوري (Push-To-Talk) متكامل للمتصفح وتطبيقات الهاتف (Capacitor / Cordova / PWA)
 * - يتصل بقاعدة MongoDB عبر الخادم الموحد
 * - يولد نغمة لاسلكي الشرطة (Chirp / Roger Beep + Static Squelch) عبر Web Audio API بدون ملفات خارجية
 * - يرسل الصوت المسجل فور إفلات الزر إلى جميع الأجهزة المثبتة للتطبيق
 * - يستقبل الرسائل الصوتية الجديدة تلقائياً ويشغل نغمة التنبيه ثم يفتح السماعة الخارجية تلقائياً
 */

(function () {
  "use strict";

  // 1. إعدادات الاتصال بقاعدة بيانات MongoDB
  const MONGO_API_URL = "https://table-3-spmr.onrender.com/api/schedule/main_school_2026_2027";
  const POLL_INTERVAL_MS = 1800; // فحص النداءات الجديدة كل 1.8 ثانية
  const MAX_HISTORY_MESSAGES = 15; // الاحتفاظ بآخر 15 رسالة صوتية في MongoDB

  // معرف فريد لكل هاتف/جهاز حتى لا يعيد الجهاز سماع صوته نفسه
  const DEVICE_ID = localStorage.getItem("ptt_device_id") ||
    ("dev_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8));
  localStorage.setItem("ptt_device_id", DEVICE_ID);

  // عناصر الواجهة
  const pttButton = document.getElementById("ptt-button");
  const pttLabel = document.getElementById("ptt-label");
  const pttSub = document.getElementById("ptt-sub");
  const stateDisplay = document.getElementById("state-display");
  const senderDisplay = document.getElementById("sender-display");
  const statusLed = document.getElementById("status-led");
  const statusText = document.getElementById("status-text");
  const deviceNameInput = document.getElementById("device-name");
  const btnArmAudio = document.getElementById("btn-arm-audio");
  const logList = document.getElementById("log-list");

  // استرجاع اسم الجهاز المحفوظ
  if (deviceNameInput) {
    deviceNameInput.value = localStorage.getItem("ptt_device_name") || "جهاز مشرف";
    deviceNameInput.addEventListener("change", () => {
      localStorage.setItem("ptt_device_name", deviceNameInput.value.trim() || "جهاز مشرف");
    });
  }

  // متغيرات الحالة والصوت
  let audioCtx = null;
  let mediaRecorder = null;
  let audioChunks = [];
  let activeStream = null;
  let isTransmitting = false;
  let isPlayingIncoming = false;
  let lastPlayedMessageId = localStorage.getItem("ptt_last_played_id") || "";
  let incomingQueue = [];
  let cachedServerDoc = {};

  // =========================================================================
  // 2. تهيئة محرك الصوت وتوجيه الصوت للسماعة الخارجية للهاتف (Loudspeaker)
  // =========================================================================
  function ensureAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // تفعيل السماعة الخارجية تلقائياً عند وجود جسر تطبيق هاتف (Cordova / Capacitor)
  function routeToLoudspeaker() {
    try {
      // في حال تحويل الصفحة إلى تطبيق عبر Cordova / Capacitor مع إضافة AudioToggle
      if (window.AudioToggle && typeof window.AudioToggle.setAudioMode === "function") {
        window.AudioToggle.setAudioMode(window.AudioToggle.SPEAKER);
      }
      // طلب إبقاء الشاشة مستيقظة أثناء الاستقبال
      if ("wakeLock" in navigator && navigator.wakeLock) {
        navigator.wakeLock.request("screen").catch(() => {});
      }
    } catch (e) {}
  }

  // زر تفعيل الصوت لضمان سماح المتصفح بالتشغيل التلقائي
  if (btnArmAudio) {
    btnArmAudio.addEventListener("click", () => {
      ensureAudioContext();
      routeToLoudspeaker();
      playPoliceRadioTone("start");
      btnArmAudio.textContent = "السماعة مفعّلة 🔊";
      btnArmAudio.classList.add("active");
    });
  }

  // فتح قفل الصوت عند أول لمسة في أي مكان بالصفحة
  document.addEventListener("pointerdown", () => {
    ensureAudioContext();
    routeToLoudspeaker();
  }, { once: true });

  // =========================================================================
  // 3. توليد نغمة لاسلكي الشرطة (Police Walkie-Talkie Chirp & Squelch)
  // =========================================================================
  function playPoliceRadioTone(type = "incoming") {
    return new Promise((resolve) => {
      try {
        const ctx = ensureAudioContext();
        const now = ctx.currentTime;

        // أ) نغمة التردد المزدوجة المميزة للاسلكي الشرطة (Dual-Tone Chirp)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";

        if (type === "start") {
          // نغمة بداية الإرسال (PTT Press): صعود سريع حاد
          osc.frequency.setValueAtTime(1150, now);
          osc.frequency.setValueAtTime(1650, now + 0.06);
          osc.frequency.setValueAtTime(2100, now + 0.12);
        } else if (type === "end") {
          // نغمة نهاية الإرسال (Roger Beep): نغمتان قصيرتان
          osc.frequency.setValueAtTime(1850, now);
          osc.frequency.setValueAtTime(1350, now + 0.07);
        } else {
          // نغمة استقبال نداء وارد على جميع الهواتف (Police Dispatch Alert)
          osc.frequency.setValueAtTime(1320, now);
          osc.frequency.setValueAtTime(1980, now + 0.06);
          osc.frequency.setValueAtTime(1320, now + 0.12);
          osc.frequency.setValueAtTime(2200, now + 0.18);
        }

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.32, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);

        // ب) إضافة صوت تشويش اللاسلكي الخفيف (Radio Static Burst)
        const bufferSize = Math.floor(ctx.sampleRate * 0.14);
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = (Math.random() * 2 - 1) * 0.18;
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = "bandpass";
        bandpass.frequency.value = 1800;

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.15, now + 0.22);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

        whiteNoise.connect(bandpass);
        bandpass.connect(noiseGain);
        noiseGain.connect(ctx.destination);

        whiteNoise.start(now + 0.22);
        whiteNoise.stop(now + 0.36);

        setTimeout(resolve, 370);
      } catch (err) {
        resolve();
      }
    });
  }

  // =========================================================================
  // 4. تسجيل الصوت عند الضغط على الزر وإرساله إلى MongoDB عند الإفلات
  // =========================================================================
  async function startTransmitting(ev) {
    if (ev) ev.preventDefault();
    if (isTransmitting) return;

    isTransmitting = true;
    audioChunks = [];
    ensureAudioContext();

    // تحديث الواجهة لوضع الإرسال
    pttButton.classList.add("transmitting");
    statusLed.className = "led tx";
    statusText.textContent = "جاري الإرسال المباشر...";
    stateDisplay.textContent = "🔴 أنت تتحدث الآن للجميع";
    senderDisplay.textContent = "أفلت الزر لإرسال الرسالة الصوتية فوراً";
    pttLabel.textContent = "تحدث الآن...";

    // تشغيل نغمة بدء اللاسلكي
    await playPoliceRadioTone("start");

    try {
      activeStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : (MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "");

      mediaRecorder = mimeType
        ? new MediaRecorder(activeStream, { mimeType })
        : new MediaRecorder(activeStream);

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // إيقاف الميكروفون
        if (activeStream) {
          activeStream.getTracks().forEach((track) => track.stop());
          activeStream = null;
        }

        // تشغيل نغمة نهاية الكلام (Roger Beep)
        await playPoliceRadioTone("end");

        if (!audioChunks.length) return;
        const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });

        // تجاهل التسجيلات القصيرة جداً (أقل من 0.3 ثانية)
        if (blob.size < 800) {
          resetIdleUI();
          return;
        }

        await broadcastVoiceToMongo(blob);
      };

      mediaRecorder.start(100);
    } catch (err) {
      isTransmitting = false;
      resetIdleUI();
      alert("يرجى السماح للتطبيق بالوصول إلى الميكروفون للتحدث.");
    }
  }

  function stopTransmitting(ev) {
    if (ev) ev.preventDefault();
    if (!isTransmitting) return;
    isTransmitting = false;

    pttButton.classList.remove("transmitting");
    stateDisplay.textContent = "⏳ جاري إرسال البث لجميع الأجهزة...";
    pttLabel.textContent = "اضغط للتحدث";

    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    } else {
      resetIdleUI();
    }
  }

  function resetIdleUI() {
    if (isTransmitting || isPlayingIncoming) return;
    pttButton.classList.remove("transmitting", "receiving");
    statusLed.className = "led";
    statusText.textContent = "جاهز للاستقبال";
    stateDisplay.textContent = "في وضع الاستماع التلقائي";
    senderDisplay.textContent = "اضغط مع الاستمرار على الزر للتحدث";
    pttLabel.textContent = "اضغط للتحدث";
  }

  // تحويل الصوت إلى Base64 ورفعه إلى MongoDB
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function broadcastVoiceToMongo(audioBlob) {
    try {
      const base64Audio = await blobToBase64(audioBlob);
      const senderName = (deviceNameInput && deviceNameInput.value.trim()) || "جهاز مشرف";
      const messageId = "msg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);

      // تعليم الرسالة كمقروءة على الجهاز المرسل حتى لا يسمع صدى صوته
      lastPlayedMessageId = messageId;
      localStorage.setItem("ptt_last_played_id", messageId);

      // جلب أحدث نسخة من المستند في MongoDB لعدم الكتابة فوق بيانات الجدول أو الحضور
      let latestDoc = cachedServerDoc || {};
      try {
        const getRes = await fetch(`${MONGO_API_URL}?_t=${Date.now()}`, { cache: "no-store" });
        const json = await getRes.json();
        latestDoc = (json && json.data) || json || {};
      } catch (e) {}

      const existingHistory = Array.isArray(latestDoc.walkieTalkieHistory)
        ? latestDoc.walkieTalkieHistory
        : [];

      const newMessage = {
        id: messageId,
        senderId: DEVICE_ID,
        senderName: senderName,
        audioData: base64Audio,
        createdAt: new Date().toISOString()
      };

      const updatedHistory = [newMessage, ...existingHistory].slice(0, MAX_HISTORY_MESSAGES);

      const putRes = await fetch(MONGO_API_URL, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...latestDoc,
          walkieTalkieLatest: newMessage,
          walkieTalkieHistory: updatedHistory
        })
      });

      if (!putRes.ok) throw new Error("فشل الإرسال إلى الخادم");

      renderHistoryLog(updatedHistory);
      resetIdleUI();
    } catch (err) {
      statusLed.className = "led off";
      statusText.textContent = "تعذر الإرسال - تحقق من الإنترنت";
      setTimeout(resetIdleUI, 2000);
    }
  }

  // =========================================================================
  // 5. استقبال النداءات تلقائياً وفتح السماعة الخارجية مع نغمة الشرطة
  // =========================================================================
  async function pollIncomingBroadcasts() {
    try {
      const res = await fetch(`${MONGO_API_URL}?_t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      const doc = (json && json.data) || json || {};
      cachedServerDoc = doc;

      const history = Array.isArray(doc.walkieTalkieHistory) ? doc.walkieTalkieHistory : [];
      if (history.length) {
        renderHistoryLog(history);
      }

      const latest = doc.walkieTalkieLatest || history[0];
      if (!latest || !latest.id || !latest.audioData) return;

      // تجاهل الرسائل القديمة أو الصادرة من نفس هذا الجهاز
      if (latest.id === lastPlayedMessageId) return;
      if (latest.senderId === DEVICE_ID) {
        lastPlayedMessageId = latest.id;
        localStorage.setItem("ptt_last_played_id", latest.id);
        return;
      }

      // إضافة الرسالة الجديدة إلى طابور التشغيل التلقائي
      lastPlayedMessageId = latest.id;
      localStorage.setItem("ptt_last_played_id", latest.id);
      incomingQueue.push(latest);
      processIncomingQueue();
    } catch (e) {
      // تجاهل أخطاء الشبكة المؤقتة وإعادة المحاولة في الدورة التالية
    }
  }

  async function processIncomingQueue() {
    if (isPlayingIncoming || !incomingQueue.length) return;
    isPlayingIncoming = true;

    const msg = incomingQueue.shift();
    routeToLoudspeaker();

    // تحديث الواجهة لحالة الاستقبال المباشر
    pttButton.classList.add("receiving");
    statusLed.className = "led rx";
    statusText.textContent = "نداء وارد الآن!";
    stateDisplay.textContent = `🔊 يتحدث الآن: ${msg.senderName || "جهاز متصل"}`;
    senderDisplay.textContent = "السماعة الخارجية مفتوحة تلقائياً";

    // 1. تشغيل نغمة لاسلكي الشرطة للتنبيه قبل الصوت
    await playPoliceRadioTone("incoming");

    // 2. تشغيل الصوت المرسل بأعلى مستوى عبر السماعة الخارجية
    await new Promise((resolve) => {
      const audio = new Audio(msg.audioData);
      audio.volume = 1.0;
      audio.setAttribute("playsinline", "true");

      audio.onended = async () => {
        await playPoliceRadioTone("end");
        resolve();
      };
      audio.onerror = () => resolve();

      audio.play().catch((err) => {
        console.warn("Autoplay blocked until user interacts once:", err);
        resolve();
      });
    });

    isPlayingIncoming = false;
    if (incomingQueue.length > 0) {
      processIncomingQueue();
    } else {
      resetIdleUI();
    }
  }

  // عرض سجل آخر النداءات الصوتية مع إمكانية إعادة الاستماع
  function renderHistoryLog(history) {
    if (!logList) return;
    logList.innerHTML = history
      .slice(0, 8)
      .map((item, idx) => {
        const timeStr = item.createdAt
          ? new Date(item.createdAt).toLocaleTimeString("ar-JO", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          : "";
        return `
          <div class="log-item">
            <div>
              <strong>${item.senderName || "جهاز"}</strong>
              <span style="color:#94a3b8;margin-right:6px;">${timeStr}</span>
            </div>
            <button type="button" class="play-mini" data-idx="${idx}">استماع 🔊</button>
          </div>
        `;
      })
      .join("");

    logList.querySelectorAll(".play-mini").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-idx"));
        const item = history[idx];
        if (!item || !item.audioData) return;
        routeToLoudspeaker();
        await playPoliceRadioTone("incoming");
        const a = new Audio(item.audioData);
        a.volume = 1.0;
        a.play().catch(() => {});
      });
    });
  }

  // =========================================================================
  // 6. ربط أحداث اللمس والماوس بزر التحدث (Push-To-Talk)
  // =========================================================================
  if (pttButton) {
    pttButton.addEventListener("pointerdown", startTransmitting);
    pttButton.addEventListener("pointerup", stopTransmitting);
    pttButton.addEventListener("pointerleave", stopTransmitting);
    pttButton.addEventListener("pointercancel", stopTransmitting);
    pttButton.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // بدء الاستماع الفوري للنداءات الواردة من MongoDB
  pollIncomingBroadcasts();
  setInterval(pollIncomingBroadcasts, POLL_INTERVAL_MS);
})();
