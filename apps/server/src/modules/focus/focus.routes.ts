/**
 * Focus session routes — log completed sessions, query history.
 */

import { Hono } from "hono";
import { z } from "zod";
import type Database from "better-sqlite3";
import { createId } from "@stellar/core";
import { requireAuth } from "../../middleware/auth.middleware.js";

const sessionSchema = z.object({
  mode: z.enum(["pomodoro", "deep", "sprint"]),
  durationMinutes: z.number().int().min(1),
  startedAt: z.number(),
  endedAt: z.number().optional(),
  courseId: z.string().optional(),
  taskId: z.string().optional(),
  tagIds: z.array(z.string()).default([]),
  note: z.string().default(""),
});

export function focusRoutes(db: Database.Database) {
  const app = new Hono();

  app.use("*", requireAuth);

  /** POST /sessions — Log a focus session */
  app.post("/sessions", async (c) => {
    const userId = c.get("userId") as string;
    const body = await c.req.json();
    const parsed = sessionSchema.safeParse(body);

    if (!parsed.success) {
      return c.json({ error: "Invalid session data", details: parsed.error.flatten() }, 400);
    }

    const s = parsed.data;
    const id = createId();

    db.prepare(
      `INSERT INTO focus_sessions (id, user_id, course_id, task_id, mode, duration_min, started_at, ended_at, tag_ids_json, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, userId, s.courseId ?? null, s.taskId ?? null, s.mode, s.durationMinutes, s.startedAt, s.endedAt ?? null, JSON.stringify(s.tagIds), s.note);

    return c.json({ id });
  });

  /** GET /sessions — Get focus sessions (optionally filtered by time) */
  app.get("/sessions", (c) => {
    const userId = c.get("userId") as string;
    const since = c.req.query("since");

    let rows;
    if (since) {
      rows = db.prepare(
        "SELECT * FROM focus_sessions WHERE user_id = ? AND started_at >= ? ORDER BY started_at DESC"
      ).all(userId, parseInt(since, 10));
    } else {
      rows = db.prepare(
        "SELECT * FROM focus_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 100"
      ).all(userId);
    }

    return c.json(rows);
  });

  return app;
}
