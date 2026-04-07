/**
 * State sync routes — store and retrieve app state JSON.
 */

import { Hono } from "hono";
import type Database from "better-sqlite3";
import { requireAuth } from "../../middleware/auth.middleware.js";

export function syncRoutes(db: Database.Database) {
  const app = new Hono();

  app.use("*", requireAuth);

  /** GET /state — Retrieve the user's saved state */
  app.get("/state", (c) => {
    const userId = c.get("userId") as string;
    const row = db
      .prepare("SELECT state_json FROM user_state WHERE user_id = ?")
      .get(userId) as { state_json: string } | undefined;

    return c.json(row?.state_json ? JSON.parse(row.state_json) : {});
  });

  /** PUT /state — Save the user's state */
  app.put("/state", async (c) => {
    const userId = c.get("userId") as string;
    const body = await c.req.text();

    db.prepare(
      "INSERT INTO user_state (user_id, state_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at"
    ).run(userId, body, Date.now());

    return c.json({ ok: true });
  });

  return app;
}
