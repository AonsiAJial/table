require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { MongoClient } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://thaherdfg_db_user:<db_password>@cluster0.tndqbrj.mongodb.net/?retryWrites=true&w=majority";
const DB_NAME = process.env.DB_NAME || "school_schedules_db";
const COLLECTION_NAME = process.env.COLLECTION_NAME || "schedules";

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// تقديم ملفات الواجهة (dashboard.html, login.html, mongo-storage.js) من نفس المجلد أو مجلد public
app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, "public")));

let schedulesCollection = null;

async function connectMongo() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  schedulesCollection = db.collection(COLLECTION_NAME);
  await schedulesCollection.createIndex({ docId: 1 }, { unique: true });
  console.log(`✅ Connected to MongoDB (${DB_NAME}.${COLLECTION_NAME})`);
}

// 1. جلب آخر نسخة محفوظة تلقائياً عند فتح dashboard.html
app.get("/api/schedule/:docId", async (req, res) => {
  try {
    if (!schedulesCollection) {
      return res.status(503).json({ ok: false, message: "Database not ready" });
    }

    const docId = req.params.docId || "main_school_2026_2027";
    const doc = await schedulesCollection.findOne(
      { docId },
      { projection: { _id: 0 } }
    );

    if (!doc) {
      return res.json({ ok: true, data: null });
    }

    return res.json({
      ok: true,
      data: {
        docId: doc.docId,
        updatedAt: doc.updatedAt,
        grid: doc.grid || null,
        overrides: doc.overrides || null
      }
    });
  } catch (err) {
    console.error("GET /api/schedule error:", err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// 2. الحفظ التلقائي للتعديلات (PUT أو POST)
async function upsertScheduleHandler(req, res) {
  try {
    if (!schedulesCollection) {
      return res.status(503).json({ ok: false, message: "Database not ready" });
    }

    const docId =
      req.params.docId || req.body?.docId || "main_school_2026_2027";
    const { grid, overrides, updatedAt } = req.body || {};

    const updateDoc = {
      docId,
      updatedAt: updatedAt || new Date().toISOString()
    };

    if (grid !== undefined) updateDoc.grid = grid;
    if (overrides !== undefined) updateDoc.overrides = overrides;

    await schedulesCollection.updateOne(
      { docId },
      { $set: updateDoc },
      { upsert: true }
    );

    return res.json({
      ok: true,
      docId,
      updatedAt: updateDoc.updatedAt
    });
  } catch (err) {
    console.error("SAVE /api/schedule error:", err);
    return res.status(500).json({ ok: false, error: err.message });
  }
}

app.put("/api/schedule/:docId", upsertScheduleHandler);
app.post("/api/schedule/:docId", upsertScheduleHandler);
app.put("/api/schedule", upsertScheduleHandler);
app.post("/api/schedule", upsertScheduleHandler);

// فحص حالة الخادم
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    mongoConnected: Boolean(schedulesCollection),
    timestamp: new Date().toISOString()
  });
});

connectMongo()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect to MongoDB:", err);
    process.exit(1);
  });
