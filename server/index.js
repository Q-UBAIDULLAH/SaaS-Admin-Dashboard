import express from "express";
import app from "./src/expressApp.js";
import { connectDB } from "./src/config/db.js";

// Vercel entry point. Local development uses src/local.js instead.
const root = express();

// Cheap liveness check that doesn't need the database.
root.get("/api/health", (_req, res) => res.json({ ok: true }));

root.use(async (_req, res, next) => {
  try {
    await connectDB(process.env.MONGODB_URI);
    next();
  } catch (err) {
    console.error("DB connection failed:", err.message);
    res.status(500).json({ error: "Database unavailable" });
  }
});

root.use(app);

export default root;
