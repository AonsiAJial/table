const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || "school_schedules_db";
const COLLECTION_NAME = process.env.COLLECTION_NAME || "schedules";
const ASHGHAL_COLLECTION_NAME = process.env.ASHGHAL_COLLECTION_NAME || "ashghal_json_exports";

if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI environment variable");
  process.exit(1);
}

app.use(cors());
app.use(express.json({ limit: "15mb" }));

let schedulesCol = null;
let ashghalJsonCol = null;

async function connectMongo() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);

  schedulesCol = db.collection(COLLECTION_NAME);
  ashghalJsonCol = db.collection(ASHGHAL_COLLECTION_NAME);

  await schedulesCol.createIndex({ docId: 1 }, { unique: true });
  await ashghalJsonCol.createIndex({ docId: 1 }, { unique: true });
  console.log(`Connected to MongoDB: ${DB_NAME}`);
}

function buildAshghalJsonPayload(docId, overrides = {}, grid = null) {
  const list = Object.values(overrides || {});
  return {
    docId,
    exportedAt: new Date().toISOString(),
    overridesCount: list.length,
    overrides: list,
    overridesMap: overrides || {},
    ...(grid ? { grid } : {})
  };
}

// قراءة الحالة الكاملة (الجدول + الأشغال)
app.get("/api/schedule/:docId", async (req, res) => {
  try {
    if (!schedulesCol) return res.status(503).json({ ok: false, error: "DB not ready" });
    const docId = req.params.docId || "main_school_2026_2027";
    const doc = await schedulesCol.findOne({ docId }, { projection: { _id: 0 } });
    return res.json({
      ok: true,
      data: doc
        ? {
            docId: doc.docId,
            updatedAt: doc.updatedAt,
            grid: doc.grid || null,
            overrides: doc.overrides || {}
          }
        : null
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// حفظ الحالة الكاملة وتحديث وثيقة JSON الخاصة ببرنامج الأشغال تلقائياً في MongoDB
async function handleSaveSchedule(req, res) {
  try {
    if (!schedulesCol || !ashghalJsonCol) {
      return res.status(503).json({ ok: false, error: "DB not ready" });
    }
    const docId = req.params.docId || req.body?.docId || "main_school_2026_2027";
    const body = req.body || {};
    const grid = body.grid !== undefined ? body.grid : body.data?.grid;
    const overrides = body.overrides !== undefined ? body.overrides : (body.data?.overrides || {});
    const updatedAt = new Date().toISOString();

    const stateDoc = { docId, updatedAt };
    if (grid !== undefined) stateDoc.grid = grid;
    if (overrides !== undefined) stateDoc.overrides = overrides;

    await schedulesCol.updateOne({ docId }, { $set: stateDoc }, { upsert: true });

    // تصدير وحفظ برنامج الأشغال كـ JSON تلقائياً في مجموعة ashghal_json_exports
    const ashghalJsonDoc = buildAshghalJsonPayload(docId, overrides || {});
    await ashghalJsonCol.updateOne({ docId }, { $set: ashghalJsonDoc }, { upsert: true });

    return res.json({
      ok: true,
      docId,
      updatedAt,
      ashghalJsonExported: true,
      overridesCount: ashghalJsonDoc.overridesCount
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

app.put("/api/schedule/:docId", handleSaveSchedule);
app.post("/api/schedule/:docId", handleSaveSchedule);
app.put("/api/schedule", handleSaveSchedule);
app.post("/api/schedule", handleSaveSchedule);

// جلب ملف JSON الخاص ببرنامج الأشغال مباشرة من MongoDB
app.get("/api/ashghal-json/:docId", async (req, res) => {
  try {
    if (!ashghalJsonCol) return res.status(503).json({ ok: false, error: "DB not ready" });
    const docId = req.params.docId || "main_school_2026_2027";
    const doc = await ashghalJsonCol.findOne({ docId }, { projection: { _id: 0 } });
    if (req.query.download === "1") {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="ashghal_${docId}.json"`);
    }
    return res.json(doc || buildAshghalJsonPayload(docId, {}));
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/ashghal-json", (req, res) => {
  req.params.docId = req.query.docId || "main_school_2026_2027";
  return app._router.handle(req, res, () => {});
});

// حفظ JSON برنامج الأشغال مباشرة عبر POST/PUT
async function handleDirectAshghalJson(req, res) {
  try {
    if (!ashghalJsonCol) return res.status(503).json({ ok: false, error: "DB not ready" });
    const docId = req.params.docId || req.body?.docId || "main_school_2026_2027";
    const overrides = req.body?.overridesMap || req.body?.overrides || {};
    const doc = buildAshghalJsonPayload(docId, overrides);
    await ashghalJsonCol.updateOne({ docId }, { $set: doc }, { upsert: true });
    return res.json({ ok: true, docId, exportedAt: doc.exportedAt, overridesCount: doc.overridesCount });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

app.post("/api/ashghal-json/:docId", handleDirectAshghalJson);
app.put("/api/ashghal-json/:docId", handleDirectAshghalJson);
app.post("/api/ashghal-json", handleDirectAshghalJson);
app.put("/api/ashghal-json", handleDirectAshghalJson);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, mongoConnected: Boolean(schedulesCol && ashghalJsonCol) });
});

connectMongo()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err);
    process.exit(1);
  });
