/**
 * Stellar API Server — Hono + Node.js HTTP adapter.
 * Provides REST endpoints for auth, sync, chat, materials, calendar, and social.
 * All routes validate input with Zod. All SQL is parameterized.
 */

import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { chatRoutes } from "./modules/chat/chat.routes.js";
import { syncRoutes } from "./modules/sync/sync.routes.js";
import { focusRoutes } from "./modules/focus/focus.routes.js";
import { materialRoutes } from "./modules/materials/material.routes.js";
import { calendarRoutes } from "./modules/calendar/calendar.routes.js";
import { socialRoutes } from "./modules/social/social.routes.js";
import { providerRoutes } from "./modules/providers/provider.routes.js";
import { initializeDatabase } from "./core/database.js";

/* ── Initialize ──────────────────────────────────────── */

const db = initializeDatabase();
const app = new Hono();

/* ── Middleware ───────────────────────────────────────── */

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173", "tauri://localhost"],
    credentials: true,
  })
);

/* ── Health Check ────────────────────────────────────── */

app.get("/api/health", (c) => c.json({ status: "ok", version: "0.1.0" }));

/* ── Route Modules ───────────────────────────────────── */

app.route("/api/auth", authRoutes(db));
app.route("/api/sync", syncRoutes(db));
app.route("/api/focus", focusRoutes(db));
app.route("/api/chat", chatRoutes(db));
app.route("/api/materials", materialRoutes(db));
app.route("/api/calendar", calendarRoutes(db));
app.route("/api/social", socialRoutes(db));
app.route("/api/providers", providerRoutes(db));

/* ── Start Server ────────────────────────────────────── */

const PORT = parseInt(process.env.PORT ?? "8787", 10);

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`Stellar server running at http://127.0.0.1:${info.port}`);
});

export { app };
