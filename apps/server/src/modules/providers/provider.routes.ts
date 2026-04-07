/**
 * Provider secret routes — securely store/retrieve API keys.
 * Keys are stored in a separate table, never in the app state JSON.
 */

import { Hono } from "hono";
import { z } from "zod";
import type Database from "better-sqlite3";
import { requireAuth } from "../../middleware/auth.middleware.js";

const secretSchema = z.object({
  providerId: z.string(),
  apiKey: z.string().min(1),
  extraHeaders: z.record(z.string()).optional(),
});

export function providerRoutes(db: Database.Database) {
  const app = new Hono();

  app.use("*", requireAuth);

  /** PUT /secret — Store an API key for a provider */
  app.put("/secret", async (c) => {
    const userId = c.get("userId") as string;
    const body = await c.req.json();
    const parsed = secretSchema.safeParse(body);

    if (!parsed.success) {
      return c.json({ error: "Invalid input" }, 400);
    }

    const { providerId, apiKey, extraHeaders } = parsed.data;

    db.prepare(
      `INSERT INTO provider_secrets (user_id, provider_id, api_key, extra_headers_json, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, provider_id) DO UPDATE SET
         api_key = excluded.api_key,
         extra_headers_json = excluded.extra_headers_json,
         updated_at = excluded.updated_at`
    ).run(userId, providerId, apiKey, JSON.stringify(extraHeaders ?? {}), Date.now());

    return c.json({ ok: true });
  });

  /** GET /secrets — List configured provider IDs (without exposing keys) */
  app.get("/secrets", (c) => {
    const userId = c.get("userId") as string;

    const rows = db.prepare(
      "SELECT provider_id, updated_at FROM provider_secrets WHERE user_id = ?"
    ).all(userId) as Array<{ provider_id: string; updated_at: number }>;

    return c.json(rows.map((r) => ({ providerId: r.provider_id, updatedAt: r.updated_at })));
  });

  /** DELETE /secret/:providerId — Remove an API key */
  app.delete("/secret/:providerId", (c) => {
    const userId = c.get("userId") as string;
    const providerId = c.req.param("providerId");

    db.prepare(
      "DELETE FROM provider_secrets WHERE user_id = ? AND provider_id = ?"
    ).run(userId, providerId);

    return c.json({ ok: true });
  });

  return app;
}
