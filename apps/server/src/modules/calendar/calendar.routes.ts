/**
 * Calendar routes — import ICS calendars, list events.
 */

import { Hono } from "hono";
import { z } from "zod";
import type Database from "better-sqlite3";
import { createId } from "@stellar/core";
import { requireAuth } from "../../middleware/auth.middleware.js";

const importSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
});

export function calendarRoutes(db: Database.Database) {
  const app = new Hono();

  app.use("*", requireAuth);

  /** POST /import — Import events from an ICS URL */
  app.post("/import", async (c) => {
    const userId = c.get("userId") as string;
    const body = await c.req.json();
    const parsed = importSchema.safeParse(body);

    if (!parsed.success) {
      return c.json({ error: "Invalid input" }, 400);
    }

    const { name, url } = parsed.data;
    const sourceId = createId();

    /* Save calendar source */
    db.prepare(
      "INSERT INTO calendar_sources (id, user_id, name, kind, origin) VALUES (?, ?, ?, 'ics_url', ?)"
    ).run(sourceId, userId, name, url);

    /* Fetch and parse ICS */
    try {
      const ical = await import("node-ical");
      const events = await ical.async.fromURL(url);
      let count = 0;

      const insertStmt = db.prepare(
        `INSERT INTO calendar_events (id, source_id, user_id, external_id, title, start_at, end_at, location, description, course_hint, tags_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]')
         ON CONFLICT(id) DO NOTHING`
      );

      for (const [uid, event] of Object.entries(events)) {
        if (event.type !== "VEVENT") continue;
        const vevent = event as any;

        const startAt = vevent.start ? new Date(vevent.start).getTime() : 0;
        const endAt = vevent.end ? new Date(vevent.end).getTime() : startAt + 3600000;

        if (!startAt) continue;

        insertStmt.run(
          createId(),
          sourceId,
          userId,
          uid,
          vevent.summary ?? "Untitled",
          startAt,
          endAt,
          vevent.location ?? null,
          vevent.description ?? null,
          null
        );
        count++;
      }

      return c.json({ sourceId, eventCount: count });
    } catch (err) {
      return c.json({ error: "Failed to fetch or parse ICS" }, 500);
    }
  });

  /** GET /events — List calendar events */
  app.get("/events", (c) => {
    const userId = c.get("userId") as string;
    const from = c.req.query("from");
    const to = c.req.query("to");

    let rows;
    if (from && to) {
      rows = db.prepare(
        "SELECT * FROM calendar_events WHERE user_id = ? AND start_at >= ? AND start_at <= ? ORDER BY start_at ASC"
      ).all(userId, parseInt(from, 10), parseInt(to, 10));
    } else {
      rows = db.prepare(
        "SELECT * FROM calendar_events WHERE user_id = ? ORDER BY start_at ASC LIMIT 200"
      ).all(userId);
    }

    return c.json(rows);
  });

  /** GET /sources — List calendar sources */
  app.get("/sources", (c) => {
    const userId = c.get("userId") as string;
    const rows = db.prepare(
      "SELECT * FROM calendar_sources WHERE user_id = ? ORDER BY created_at DESC"
    ).all(userId);
    return c.json(rows);
  });

  return app;
}
