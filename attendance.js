js_code = r"""(function () {
  "use strict";

  const MONGO_ENDPOINT = "https://table-3-spmr.onrender.com/api/schedule/main_school_2026_2027";
  const LOCAL_KEY = "abs_late_247_cache_v2";
  const PDFJS_MODULE_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.269/build/pdf.min.mjs";
  const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.269/build/pdf.worker.min.mjs";

  const STAFF = [
    { nationalId: "9921028013", name: "احمد محمد عبد الرحيم ابو عناب", role: "معلم", ministryId: "195360", spec: "اجتماعيات" },
    { nationalId: "9991047583", name: "مؤمن محمد توفيق عبد ربه", role: "معلم", ministryId: "220551", spec: "اجتماعيات" },
    { nationalId: "9971039379", name: "محمد سالم مصطفى العايد", role: "معلم", ministryId: "214053", spec: "اجتماعيات" },
    { nationalId: "9941000442", name: "احمد محمد هاشم محمد", role: "معلم", ministryId: "202276", spec: "انجليزي" },
    { nationalId: "9941027059", name: "ايسر نائل سعيد ياسين", role: "معلم", ministryId: "202316", spec: "انجليزي" },
    { nationalId: "9881011900", name: "غسان مهدى احمد احميدى", role: "معلم", ministryId: "188621", spec: "انجليزي" },
    { nationalId: "9881035225", name: "مشهور فهيم سليمان الصمادي", role: "معلم", ministryId: "202313", spec: "انجليزي" },
    { nationalId: "9941071197", name: "يوسف محمد ابراهيم خواجه", role: "معلم", ministryId: "217510", spec: "انجليزي" },
    { nationalId: "9791038523", name: "محمد عبد الفتاح طه خليل", role: "معلم", ministryId: "158461", spec: "حاسوب" },
    { nationalId: "9941004761", name: "خالد عبد الله محمد البشير", role: "معلم", ministryId: "202260", spec: "دين" },
    { nationalId: "9941019649", name: "ثائر فريد احمد يحيى", role: "معلم", ministryId: "196057", spec: "دين" },
    { nationalId: "9821014711", name: "محمد فريد خليل الفيومي", role: "معلم", ministryId: "176633", spec: "دين ( لجان )" },
    { nationalId: "9971067457", name: "محمد خير محمد نذير احمد المصري", role: "معلم", ministryId: "223758", spec: "دين + دبلوم عالي" },
    { nationalId: "9941000649", name: "علاء الدين احمد صادق", role: "معلم", ministryId: "218921", spec: "رياضة" },
    { nationalId: "9711013665", name: "حاتم محمد اسماعيل عودة", role: "معلم", ministryId: "195571", spec: "رياضه" },
    { nationalId: "9941016756", name: "امجد نضال عزت ابو ليلى", role: "معلم", ministryId: "202268", spec: "رياضيات" },
    { nationalId: "9951015059", name: "ظاهر عطا الله محمود الخطيب", role: "معلم", ministryId: "202263", spec: "رياضيات" },
    { nationalId: "9901033363", name: "عزالدين ابراهيم محمد بكر", role: "معلم", ministryId: "203147", spec: "رياضيات" },
    { nationalId: "9931029836", name: "عيسى محمد احمد دار ابو عيسى", role: "معلم", ministryId: "199482", spec: "رياضيات" },
    { nationalId: "9851000789", name: "مالك عبد الله محسن النويري", role: "معلم", ministryId: "161924", spec: "رياضيات" },
    { nationalId: "9941028754", name: "بشار خلف مصطفى العايد", role: "معلم", ministryId: "208687", spec: "عربي" },
    { nationalId: "9841020777", name: "رباح احمد محمود الفضيلات", role: "معلم", ministryId: "172703", spec: "عربي" },
    { nationalId: "9901025630", name: "طارق يوسف سليمان المصالحه", role: "معلم", ministryId: "202554", spec: "عربي" },
    { nationalId: "9911011584", name: "علاء احمد حسين الدعامسه", role: "معلم", ministryId: "202555", spec: "عربي" },
    { nationalId: "2000403012", name: "محمد وليد محمد الجندي", role: "معلم", ministryId: "تعيين جديد", spec: "عربي" },
    { nationalId: "9871039189", name: "مشعل يوسف موسى الشوابكه", role: "معلم", ministryId: "202257", spec: "عربي" },
    { nationalId: "9921007889", name: "يزيد محمود احمد الكعابنة", role: "معلم", ministryId: "207234", spec: "عربي" },
    { nationalId: "9961060640", name: "حذيفه محمد عبد الجواد الخطيب", role: "معلم", ministryId: "204989", spec: "علوم" },
    { nationalId: "9841009965", name: "ابراهيم سعيد محمد الراعي", role: "معلم", ministryId: "158390", spec: "علوم" },
    { nationalId: "9941059583", name: "معتز احمد محمد جانم", role: "معلم", ministryId: "197513", spec: "علوم" },
    { nationalId: "9861003993", name: "محمد عبد الرحمن هاشم رمزي", role: "معلم", ministryId: "171886", spec: "فن" },
    { nationalId: "2000226985", name: "حسن جاسر صبحي ابو الريش", role: "معلم", ministryId: "227731", spec: "مالية + حاسوب" },
    { nationalId: "9881013424", name: "محمد احمد محمد الدعجه", role: "معلم", ministryId: "170004", spec: "متفرغ" },
    { nationalId: "9931068400", name: "علي خضر علي الزواهره", role: "معلم", ministryId: "202270", spec: "مهني" },
    { nationalId: "9821021065", name: "محمد قاسم محمد قصقص", role: "معلم", ministryId: "170272", spec: "مهني" },
    { nationalId: "9941035180", name: "ابراهيم سعدات خليل السعدى", role: "مساعد مرشد", ministryId: "207276", spec: "" },
    { nationalId: "9931069244", name: "امين اسامة امين حماد", role: "مرشد تربوي", ministryId: "197374", spec: "" },
    { nationalId: "9851007626", name: "بهاء الدين علي عبد الحميد ابو قطام", role: "امين لوازم", ministryId: "171956", spec: "" },
    { nationalId: "9801014350", name: "محمد عوض عبد القادر الخواجا", role: "مساعد مدير مدرسه - 2111", ministryId: "119829", spec: "" }
  ];

  let db = {
    punches: [],
    absences: {},
    lates: {}
  };

  let pdfjsPromise = null;
  let autoSaveTimer = null;
  let isSyncing = false;

  const norm = (s) =>
    String(s || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/\s+/g, " ")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة$/g, "ه")
      .trim()
      .toLowerCase();

  function setStatus(msg, isError = false) {
    const el = document.getElementById("pdf-status");
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? "#b91c1c" : "#475569";
  }

  function setConnectionBadge(connected, label) {
    const dot = document.getElementById("live-dot");
    const txt = document.getElementById("live-text");
    if (dot) dot.classList.toggle("offline", !connected);
    if (txt) txt.textContent = label;
  }

  function getSunday(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return dateStr;
    d.setDate(d.getDate() - d.getDay());
    return d.toISOString().slice(0, 10);
  }

  function parseMinutes(t) {
    const m = String(t || "").match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    return h <= 23 && min <= 59 ? h * 60 + min : null;
  }

  function parseDate(str, fallback) {
    const s = String(str || "");
    const iso = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
    const dmy = s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
    return fallback;
  }

  function matchPerson(text) {
    const raw = String(text || "").trim();
    const n = norm(raw);
    if (!n || n.length < 2) return null;

    // مطابقة أرقام الهوية / الرقم الوزاري (مع تجاهل أرقام الهاتف الطويلة)
    const digitsMatches = raw.match(/\b\d{6,10}\b/g) || [];
    for (const num of digitsMatches) {
      for (const s of STAFF) {
        if (num === s.nationalId || (s.ministryId && num === s.ministryId)) {
          return s.name;
        }
      }
    }

    // مطابقة تامة بالاسم الكامل
    for (const s of STAFF) {
      if (norm(s.name) === n) return s.name;
    }

    // مطابقة جميع الكلمات الجوهرية للاسم
    const words = n
      .replace(/[^ء-يa-z0-9\s]/gi, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && w !== "ابو" && w !== "عبد");

    if (words.length >= 2) {
      for (const s of STAFF) {
        const sn = norm(s.name);
        if (words.every((w) => sn.includes(w))) return s.name;
      }
    }

    // مطابقة جزئية مباشرة
    for (const s of STAFF) {
      const sn = norm(s.name);
      if (n.length >= 5 && (sn.includes(n) || n.includes(sn))) {
        return s.name;
      }
    }

    return null;
  }

  async function loadPdfJs() {
    if (window.pdfjsLib && window.pdfjsLib.getDocument) {
      return window.pdfjsLib;
    }
    if (!pdfjsPromise) {
      pdfjsPromise = import(PDFJS_MODULE_URL).then((mod) => {
        const lib = mod.default || mod;
        if (lib.GlobalWorkerOptions) {
          lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        }
        window.pdfjsLib = lib;
        return lib;
      });
    }
    return pdfjsPromise;
  }

  async function extractPdfLines(file) {
    const pdfjsLib = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
    const pdf = await loadingTask.promise;
    const allLines = [];

    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const rowsMap = new Map();
      const rawTokens = [];

      for (const item of content.items) {
        if (!item || typeof item.str !== "string" || !item.str.trim()) continue;
        const text = item.str.trim();
        rawTokens.push(text);
        const yVal = item.transform && typeof item.transform[5] === "number" ? item.transform[5] : 0;
        const xVal = item.transform && typeof item.transform[4] === "number" ? item.transform[4] : 0;
        const yBucket = Math.round(yVal / 5) * 5;
        if (!rowsMap.has(yBucket)) rowsMap.set(yBucket, []);
        rowsMap.get(yBucket).push({ x: xVal, str: text });
      }

      const sortedY = Array.from(rowsMap.keys()).sort((a, b) => b - a);
      for (const y of sortedY) {
        const line = rowsMap
          .get(y)
          .sort((a, b) => b.x - a.x)
          .map((i) => i.str)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (line) allLines.push(line);
      }

      if (rawTokens.length) {
        allLines.push(rawTokens.join(" "));
      }
    }

    return allLines;
  }

  function parsePunchesFromLines(lines, fallbackDate) {
    const found = [];
    const seenLine = new Set();

    for (const line of lines) {
      const cleanLine = String(line || "").replace(/\s+/g, " ").trim();
      if (!cleanLine || seenLine.has(cleanLine)) continue;
      seenLine.add(cleanLine);

      const date = parseDate(cleanLine, fallbackDate);
      const timeMatches = Array.from(cleanLine.matchAll(/\b(\d{1,2}:\d{2})\b/g)).map((m) => m[1]);
      const time = timeMatches.length ? timeMatches[0] : "";

      let matched = null;
      const segments = cleanLine.split(/\s{2,}|[,;|/]+/);
      for (const seg of segments) {
        const strippedSeg = seg
          .replace(/\d{4}[-/]\d{1,2}[-/]\d{1,2}/g, " ")
          .replace(/\d{1,2}[-/]\d{1,2}[-/]\d{4}/g, " ")
          .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, " ")
          .trim();
        matched = matchPerson(strippedSeg);
        if (matched) break;
      }

      if (!matched) {
        const strippedFull = cleanLine
          .replace(/\d{4}[-/]\d{1,2}[-/]\d{1,2}/g, " ")
          .replace(/\d{1,2}[-/]\d{1,2}[-/]\d{4}/g, " ")
          .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, " ")
          .trim();
        matched = matchPerson(strippedFull);
      }

      if (matched) {
        found.push({ teacher: matched, date, time });
      }
    }

    return found;
  }

  function getFilteredStaff() {
    const filterEl = document.getElementById("staff-filter");
    const filter = filterEl ? filterEl.value : "all";
    return filter === "معلم" ? STAFF.filter((s) => s.role === "معلم") : STAFF;
  }

  function getAbsentForDate(dateStr) {
    const present = new Set(db.punches.filter((p) => p.date === dateStr).map((p) => p.teacher));
    return getFilteredStaff().filter((s) => !present.has(s.name));
  }

  function computeLates() {
    const startEl = document.getElementById("work-start");
    const graceEl = document.getElementById("grace-min");
    const weekEl = document.getElementById("week-start");

    const startMin = parseMinutes(startEl ? startEl.value : "07:45");
    const grace = Math.max(0, parseInt((graceEl && graceEl.value) || "0", 10) || 0);
    const weekStart = weekEl ? weekEl.value : "";
    const wStartDate = weekStart ? new Date(weekStart + "T00:00:00") : null;
    const wEndDate = wStartDate ? new Date(wStartDate.getTime() + 6 * 86400000) : null;

    const latesObj = {};
    STAFF.forEach((s) => {
      latesObj[s.name] = [];
    });

    if (startMin === null) {
      db.lates = latesObj;
      return;
    }

    const firstPerDay = new Map();
    for (const p of db.punches) {
      if (wStartDate && wEndDate) {
        const d = new Date(p.date + "T00:00:00");
        if (isNaN(d.getTime()) || d < wStartDate || d > wEndDate) continue;
      }
      const m = parseMinutes(p.time);
      if (m === null) continue;
      const key = `${p.teacher}||${p.date}`;
      const prev = firstPerDay.get(key);
      if (!prev || m < prev.mins) {
        firstPerDay.set(key, { teacher: p.teacher, date: p.date, time: p.time, mins: m });
      }
    }

    for (const item of firstPerDay.values()) {
      const diff = item.mins - (startMin + grace);
      if (diff > 0) {
        latesObj[item.teacher].push({
          date: item.date,
          time: item.time,
          mins: diff
        });
      }
    }

    db.lates = latesObj;
  }

  function addAbsence(teacher, dateStr) {
    if (!dateStr) return;
    if (!Array.isArray(db.absences[teacher])) db.absences[teacher] = [];
    if (!db.absences[teacher].includes(dateStr)) {
      db.absences[teacher].push(dateStr);
      db.absences[teacher].sort();
    }
  }

  window.removeAbsence = function (teacher, dateStr) {
    if (!Array.isArray(db.absences[teacher])) return;
    db.absences[teacher] = db.absences[teacher].filter((d) => d !== dateStr);
    render();
    scheduleAutoSave();
  };

  function saveCache() {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(db));
    } catch (e) {}
  }

  function loadCache() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      db = {
        punches: Array.isArray(p.punches) ? p.punches : [],
        absences: p.absences && typeof p.absences === "object" ? p.absences : {},
        lates: p.lates && typeof p.lates === "object" ? p.lates : {}
      };
    } catch (e) {}
  }

  async function pushToMongo() {
    saveCache();
    if (isSyncing) return;
    isSyncing = true;
    try {
      const startEl = document.getElementById("work-start");
      const graceEl = document.getElementById("grace-min");
      const res = await fetch(MONGO_ENDPOINT, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updatedAt: new Date().toISOString(),
          workStartTime: startEl ? startEl.value : "07:45",
          graceMinutes: Number((graceEl && graceEl.value) || 0),
          attendanceRecords: {
            punches: db.punches,
            absenceDaysByTeacher: db.absences,
            latesByTeacher: db.lates
          }
        })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      setConnectionBadge(true, "MongoDB 24/7 محفوظ");
    } catch (e) {
      setConnectionBadge(false, "إعادة اتصال بـ MongoDB...");
    } finally {
      isSyncing = false;
    }
  }

  async function pullFromMongo() {
    if (isSyncing) return;
    isSyncing = true;
    try {
      const res = await fetch(`${MONGO_ENDPOINT}?_t=${Date.now()}`, { cache: "no-store" });
      const json = await res.json();
      const rec = (json && json.data && json.data.attendanceRecords) || (json && json.attendanceRecords);
      if (res.ok && rec) {
        if (Array.isArray(rec.punches)) db.punches = rec.punches;
        if (rec.absenceDaysByTeacher && typeof rec.absenceDaysByTeacher === "object") {
          db.absences = rec.absenceDaysByTeacher;
        }
        if (rec.latesByTeacher && typeof rec.latesByTeacher === "object") {
          db.lates = rec.latesByTeacher;
        }
        saveCache();
        render();
      }
      if (res.ok) setConnectionBadge(true, "MongoDB 24/7 متصل");
    } catch (e) {
      setConnectionBadge(false, "محاولة اتصال بـ MongoDB...");
    } finally {
      isSyncing = false;
    }
  }

  function scheduleAutoSave() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      pushToMongo();
    }, 150);
  }

  function render() {
    computeLates();
    const targetDateEl = document.getElementById("target-date");
    const targetDate = targetDateEl ? targetDateEl.value : "";
    const lblDate = document.getElementById("lbl-date");
    if (lblDate) lblDate.textContent = targetDate || "—";

    const absentList = getAbsentForDate(targetDate);
    const sAbsentToday = document.getElementById("s-absent-today");
    if (sAbsentToday) sAbsentToday.textContent = absentList.length;

    const absentBody = document.getElementById("absent-body");
    if (absentBody) {
      if (!absentList.length) {
        absentBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--ok);font-weight:700;">لا يوجد غائبون في هذا التاريخ</td></tr>`;
      } else {
        absentBody.innerHTML = absentList
          .map(
            (s, i) => `
          <tr>
            <td>${i + 1}</td>
            <td><strong>${s.name}</strong></td>
            <td>${s.role}${s.spec ? ` — ${s.spec}` : ""}</td>
            <td><span class="badge-abs">غائب</span></td>
          </tr>
        `
          )
          .join("");
      }
    }

    const list = getFilteredStaff();
    let totalAbsDays = 0;
    let totalWeekLates = 0;
    list.forEach((s) => {
      totalAbsDays += (db.absences[s.name] || []).length;
      totalWeekLates += (db.lates[s.name] || []).length;
    });

    const sTotalAbs = document.getElementById("s-total-abs-days");
    const sWeekLates = document.getElementById("s-week-lates");
    if (sTotalAbs) sTotalAbs.textContent = totalAbsDays;
    if (sWeekLates) sWeekLates.textContent = totalWeekLates;

    const searchEl = document.getElementById("search-box");
    const q = norm(searchEl ? searchEl.value : "");
    const visible = list.filter((s) => !q || norm(s.name).includes(q) || norm(s.spec).includes(q));

    const summaryBody = document.getElementById("summary-body");
    if (summaryBody) {
      summaryBody.innerHTML = visible
        .map((s, i) => {
          const abs = db.absences[s.name] || [];
          const lates = db.lates[s.name] || [];
          const safeName = s.name.replace(/'/g, "\\'");

          const absChips = abs.length
            ? abs
                .map(
                  (d) =>
                    `<span class="badge-abs" style="margin:1px;">${d} <button type="button" class="mini-btn" onclick="removeAbsence('${safeName}','${d}')">×</button></span>`
                )
                .join(" ")
            : `<span style="color:var(--muted)">—</span>`;

          const lateText = lates.length
            ? lates.map((l) => `${l.date} (${l.time} / +${l.mins}د)`).join("، ")
            : "لا يوجد";

          return `
          <tr>
            <td>${i + 1}</td>
            <td><strong>${s.name}</strong></td>
            <td><strong>${abs.length}</strong></td>
            <td>${absChips}</td>
            <td>${lates.length ? `<span class="badge-late">${lates.length}</span>` : `<span class="badge-ok">0</span>`}</td>
            <td style="color:var(--muted);font-size:0.78rem;">${lateText}</td>
          </tr>
        `;
        })
        .join("");
    }
  }

  async function processUploadedFile(file) {
    if (!file) return;
    setStatus("جارٍ قراءة ومعالجة ملف كشف البصمة...");

    const fallbackDateEl = document.getElementById("target-date");
    const fallbackDate = (fallbackDateEl && fallbackDateEl.value) || new Date().toISOString().slice(0, 10);

    let lines = [];
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);

    if (isPdf) {
      lines = await extractPdfLines(file);
    } else {
      const text = await file.text();
      if (/<\s*table|<html|<tr/i.test(text)) {
        const doc = new DOMParser().parseFromString(text, "text/html");
        lines = Array.from(doc.querySelectorAll("tr")).map((tr) =>
          Array.from(tr.querySelectorAll("th,td"))
            .map((td) => td.textContent.trim())
            .filter(Boolean)
            .join(" | ")
        );
      } else {
        lines = text.split(/\r?\n/);
      }
    }

    const punches = parsePunchesFromLines(lines, fallbackDate);
    if (!punches.length) {
      setStatus(
        isPdf
          ? "تم فتح ملف PDF ولكن لم يُعثر على نص واضح أو أسماء مطابقة للكشف (إذا كان الملف صورة ممسوحة ضوئياً يرجى تحويله إلى PDF نصي)."
          : "لم يتم العثور على أسماء أو أرقام مطابقة لكشف المعلمين في الملف.",
        true
      );
      return;
    }

    const seen = new Set(db.punches.map((p) => `${p.teacher}||${p.date}||${p.time}`));
    const datesInFile = new Set();

    for (const p of punches) {
      datesInFile.add(p.date);
      const k = `${p.teacher}||${p.date}||${p.time}`;
      if (!seen.has(k)) {
        seen.add(k);
        db.punches.push(p);
      }
    }

    const allDates = new Set([fallbackDate, ...datesInFile]);
    for (const d of allDates) {
      const absent = getAbsentForDate(d);
      absent.forEach((person) => addAbsence(person.name, d));
    }

    render();
    await pushToMongo();
    setStatus(`تمت معالجة الملف بنجاح (${punches.length} بصمة) وتحديث الغياب والتأخيرات وحفظها على MongoDB فوراً.`);
  }

  function init() {
    const today = new Date().toISOString().slice(0, 10);
    const targetDateEl = document.getElementById("target-date");
    const weekStartEl = document.getElementById("week-start");
    const uploadBox = document.getElementById("upload-box");
    const pdfInput = document.getElementById("pdf-input");

    if (targetDateEl && !targetDateEl.value) targetDateEl.value = today;
    if (weekStartEl && !weekStartEl.value) {
      weekStartEl.value = getSunday((targetDateEl && targetDateEl.value) || today);
    }

    if (uploadBox && pdfInput) {
      uploadBox.addEventListener("click", (ev) => {
        if (ev.target !== pdfInput) {
          pdfInput.click();
        }
      });

      uploadBox.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        uploadBox.style.borderColor = "#1e3a8a";
        uploadBox.style.background = "#eff6ff";
      });

      uploadBox.addEventListener("dragleave", () => {
        uploadBox.style.borderColor = "#94a3b8";
        uploadBox.style.background = "#f8fafc";
      });

      uploadBox.addEventListener("drop", async (ev) => {
        ev.preventDefault();
        uploadBox.style.borderColor = "#94a3b8";
        uploadBox.style.background = "#f8fafc";
        const droppedFile = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
        if (droppedFile) {
          try {
            await processUploadedFile(droppedFile);
          } catch (err) {
            setStatus("حدث خطأ أثناء معالجة الملف: " + err.message, true);
          }
        }
      });

      pdfInput.addEventListener("change", async (ev) => {
        const file = ev.target && ev.target.files && ev.target.files[0];
        if (!file) return;
        try {
          await processUploadedFile(file);
        } catch (err) {
          setStatus("حدث خطأ أثناء قراءة الملف: " + err.message, true);
        } finally {
          ev.target.value = "";
        }
      });
    }

    ["work-start", "grace-min", "target-date", "week-start", "staff-filter"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("change", () => {
        if (id === "target-date" && weekStartEl && targetDateEl) {
          weekStartEl.value = getSunday(targetDateEl.value);
        }
        render();
        scheduleAutoSave();
      });
    });

    const searchBox = document.getElementById("search-box");
    if (searchBox) searchBox.addEventListener("input", render);

    loadCache();
    render();
    pullFromMongo();

    setInterval(() => {
      if (document.visibilityState === "visible") {
        pullFromMongo();
      }
    }, 15000);

    window.addEventListener("online", () => {
      setConnectionBadge(true, "عاد الاتصال — مزامنة MongoDB...");
      pushToMongo();
    });

    window.addEventListener("offline", () => {
      setConnectionBadge(false, "انقطع الإنترنت — حفظ محلي مؤقت");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
"""

html_code = r"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>الغياب والتأخيرات — مدرسة محمد الأنسي الأساسية الثانية للبنين</title>
  <style>
    :root {
      --bg: #f1f5f9;
      --surface: #ffffff;
      --surface-alt: #f8fafc;
      --primary: #1e3a8a;
      --danger: #b91c1c;
      --danger-bg: #fef2f2;
      --warn: #b45309;
      --warn-bg: #fffbeb;
      --ok: #15803d;
      --ok-bg: #f0fdf4;
      --text: #0f172a;
      --muted: #64748b;
      --border: #cbd5e1;
      --radius: 12px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: "Segoe UI", Tahoma, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      padding: 14px;
      line-height: 1.5;
    }

    .app {
      max-width: 1240px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .top-bar {
      background: var(--primary);
      color: #fff;
      border-radius: var(--radius);
      padding: 14px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .top-bar h1 { font-size: 1.15rem; font-weight: 800; }

    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.16);
    }

    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #4ade80;
    }

    .dot.offline { background: #f87171; }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px;
    }

    .controls-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 10px;
      align-items: end;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .field label {
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--muted);
    }

    input, select {
      font-family: inherit;
      font-size: 0.85rem;
      padding: 7px 10px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #fff;
      color: var(--text);
    }

    .upload-box {
      border: 2px dashed #94a3b8;
      background: var(--surface-alt);
      border-radius: 10px;
      padding: 14px;
      text-align: center;
      cursor: pointer;
      transition: 0.15s ease;
    }

    .upload-box:hover { border-color: var(--primary); background: #eff6ff; }
    .upload-box strong { color: var(--primary); font-size: 0.92rem; }
    .upload-box span { display: block; font-size: 0.78rem; color: var(--muted); margin-top: 2px; }

    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 10px;
    }

    .stat {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      text-align: center;
    }

    .stat .num { font-size: 1.35rem; font-weight: 800; color: var(--primary); }
    .stat .lbl { font-size: 0.75rem; font-weight: 700; color: var(--muted); }

    .section-title {
      font-size: 0.95rem;
      font-weight: 800;
      color: var(--primary);
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 9px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.83rem;
      background: #fff;
    }

    th, td {
      padding: 8px 10px;
      border-bottom: 1px solid #e2e8f0;
      text-align: right;
    }

    th {
      background: #f1f5f9;
      color: var(--primary);
      font-weight: 800;
    }

    .badge-abs {
      background: var(--danger-bg);
      color: var(--danger);
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      display: inline-block;
    }

    .badge-late {
      background: var(--warn-bg);
      color: var(--warn);
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      display: inline-block;
    }

    .badge-ok {
      background: var(--ok-bg);
      color: var(--ok);
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      display: inline-block;
    }

    .mini-btn {
      font-family: inherit;
      font-size: 0.74rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 6px;
      border: 1px solid #fecaca;
      background: var(--danger-bg);
      color: var(--danger);
      cursor: pointer;
    }

    .status-note {
      font-size: 0.78rem;
      color: var(--muted);
      margin-top: 6px;
    }
  </style>
</head>
<body>
  <div class="app">
    <header class="top-bar">
      <h1>استخراج الغياب والتأخيرات من كشف البصمة</h1>
      <div class="live-pill">
        <span id="live-dot" class="dot"></span>
        <span id="live-text">MongoDB 24/7 متصل</span>
      </div>
    </header>

    <section class="card">
      <div class="controls-row">
        <div class="field">
          <label>وقت بدء الدوام</label>
          <input type="time" id="work-start" value="07:45" />
        </div>
        <div class="field">
          <label>سماحية التأخير (دقائق)</label>
          <input type="number" id="grace-min" value="0" min="0" max="120" />
        </div>
        <div class="field">
          <label>تاريخ كشف البصمة</label>
          <input type="date" id="target-date" />
        </div>
        <div class="field">
          <label>بداية الأسبوع (الأحد)</label>
          <input type="date" id="week-start" />
        </div>
        <div class="field">
          <label>الكادر</label>
          <select id="staff-filter">
            <option value="all">الجميع (39)</option>
            <option value="معلم">المعلمون فقط (35)</option>
          </select>
        </div>
      </div>

      <div id="upload-box" class="upload-box" style="margin-top:12px;">
        <input type="file" id="pdf-input" accept=".pdf,.csv,.tsv,.txt,.html,.htm,application/pdf" style="display:none" />
        <strong>📄 اضغط هنا أو اسحب ملف كشف البصمة (PDF)</strong>
        <span>يتم قراءة الملف وتحديد الغائبين وحساب التأخيرات وحفظها تلقائياً على MongoDB فوراً</span>
      </div>
      <div id="pdf-status" class="status-note"></div>
    </section>

    <section class="stats">
      <div class="stat">
        <div class="num" id="s-absent-today">0</div>
        <div class="lbl">غائبون اليوم</div>
      </div>
      <div class="stat">
        <div class="num" id="s-total-abs-days" style="color:var(--danger)">0</div>
        <div class="lbl">إجمالي أيام الغياب المحفوظة</div>
      </div>
      <div class="stat">
        <div class="num" id="s-week-lates" style="color:var(--warn)">0</div>
        <div class="lbl">تأخيرات الأسبوع</div>
      </div>
    </section>

    <section class="card">
      <div class="section-title">
        <span>الغائبون بتاريخ <span id="lbl-date">—</span></span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم الكامل</th>
              <th>الصفة / التخصص</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody id="absent-body"></tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <div class="section-title">
        <span>سجل أيام الغياب والتأخيرات</span>
        <input type="text" id="search-box" placeholder="ابحث باسم المعلم أو التخصص..." style="min-width:220px;" />
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم الكامل</th>
              <th>أيام الغياب</th>
              <th>تواريخ الغياب المحفوظة</th>
              <th>تأخيرات الأسبوع</th>
              <th>تفاصيل التأخيرات</th>
            </tr>
          </thead>
          <tbody id="summary-body"></tbody>
        </table>
      </div>
    </section>
  </div>

  <script src="attendance.js"></script>
</body>
</html>
"""

with open("attendance.js", "w", encoding="utf-8") as f:
    f.write(js_code.strip())

with open("index.html", "w", encoding="utf-8") as f:
    f.write(html_code.strip())

print("Created attendance.js and index.html successfully.")
