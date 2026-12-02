const express = require("express");
const cors = require("cors");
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

let schedulesCollection = null;

async function connectMongo() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  schedulesCollection = db.collection(COLLECTION_NAME);
  await schedulesCollection.createIndex({ docId: 1 }, { unique: true });
  console.log(`Connected to MongoDB: ${DB_NAME}.${COLLECTION_NAME}`);
}

app.get("/api/schedule/:docId", async (req, res) => {
  try {
    if (!schedulesCollection) {
      return res.status(503).json({ ok: false, message: "MongoDB not connected" });
    }
    const docId = req.params.docId || "main_school_2026_2027";
    const doc = await schedulesCollection.findOne({ docId }, { projection: { _id: 0 } });
    return res.json({
      ok: true,
      data: doc
        ? {
            docId: doc.docId,
            updatedAt: doc.updatedAt,
            grid: doc.grid || null,
            overrides: doc.overrides || null
          }
        : null
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

async function handleSave(req, res) {
  try {
    if (!schedulesCollection) {
      return res.status(503).json({ ok: false, message: "MongoDB not connected" });
    }
    const docId = req.params.docId || req.body?.docId || "main_school_2026_2027";
    const { grid, overrides, updatedAt } = req.body || {};

    const updateDoc = {
      docId,
      updatedAt: updatedAt || new Date().toISOString()
    };
    if (grid !== undefined) updateDoc.grid = grid;
    if (overrides !== undefined) updateDoc.overrides = overrides;

    await schedulesCollection.updateOne({ docId }, { $set: updateDoc }, { upsert: true });
    return res.json({ ok: true, docId, updatedAt: updateDoc.updatedAt });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

app.put("/api/schedule/:docId", handleSave);
app.post("/api/schedule/:docId", handleSave);
app.put("/api/schedule", handleSave);
app.post("/api/schedule", handleSave);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, mongoConnected: Boolean(schedulesCollection) });
});

connectMongo()
  .then(() => {
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  });
