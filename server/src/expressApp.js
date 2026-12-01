import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.js";
import meRoutes from "./routes/me.js";
import projectRoutes from "./routes/projects.js";
import memberRoutes from "./routes/members.js";
import statsRoutes from "./routes/stats.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS ?? 1));

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/dashboard/stats", statsRoutes);
app.use("/api", memberRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
