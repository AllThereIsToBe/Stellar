/**
 * Social routes — friend requests, leaderboards.
 */

import { Hono } from "hono";
import { z } from "zod";
import type Database from "better-sqlite3";
import { createId } from "@stellar/core";
import { requireAuth } from "../../middleware/auth.middleware.js";

export function socialRoutes(db: Database.Database) {
  const app = new Hono();

  app.use("*", requireAuth);

  /** POST /friend-request — Send a friend request by username */
  app.post("/friend-request", async (c) => {
    const userId = c.get("userId") as string;
    const body = await c.req.json();
    const { username } = z.object({ username: z.string() }).parse(body);

    const target = db.prepare("SELECT id FROM users WHERE username = ?").get(username) as { id: string } | undefined;
    if (!target) return c.json({ error: "User not found" }, 404);
    if (target.id === userId) return c.json({ error: "Cannot friend yourself" }, 400);

    const id = createId();
    db.prepare(
      "INSERT INTO friendships (id, requester_user_id, target_user_id, status) VALUES (?, ?, ?, 'pending')"
    ).run(id, userId, target.id);

    return c.json({ id });
  });

  /** POST /friend-respond — Accept or decline a friend request */
  app.post("/friend-respond", async (c) => {
    const userId = c.get("userId") as string;
    const body = await c.req.json();
    const { id, accept } = z.object({ id: z.string(), accept: z.boolean() }).parse(body);

    db.prepare(
      "UPDATE friendships SET status = ?, responded_at = ? WHERE id = ? AND target_user_id = ?"
    ).run(accept ? "accepted" : "declined", Date.now(), id, userId);

    return c.json({ ok: true });
  });

  /** GET /friends — List friendships */
  app.get("/friends", (c) => {
    const userId = c.get("userId") as string;

    const rows = db.prepare(`
      SELECT f.id, f.status,
        CASE WHEN f.requester_user_id = ? THEN f.target_user_id ELSE f.requester_user_id END as friend_id,
        CASE WHEN f.requester_user_id = ? THEN t.username ELSE r.username END as friend_username
      FROM friendships f
      JOIN users r ON r.id = f.requester_user_id
      JOIN users t ON t.id = f.target_user_id
      WHERE f.requester_user_id = ? OR f.target_user_id = ?
      ORDER BY f.created_at DESC
    `).all(userId, userId, userId, userId);

    return c.json(rows);
  });

  /** GET /leaderboard — Focus time leaderboard among friends */
  app.get("/leaderboard", (c) => {
    const userId = c.get("userId") as string;
    const window = c.req.query("window") ?? "week";

    const windowMs: Record<string, number> = {
      week: 7 * 86400000,
      month: 30 * 86400000,
      year: 365 * 86400000,
    };

    const since = Date.now() - (windowMs[window] ?? windowMs.week!);

    /* Get accepted friends + self */
    const rows = db.prepare(`
      SELECT u.id as user_id, u.username, COALESCE(SUM(fs.duration_min), 0) as total_minutes
      FROM users u
      LEFT JOIN focus_sessions fs ON fs.user_id = u.id AND fs.started_at >= ?
      WHERE u.id = ? OR u.id IN (
        SELECT CASE WHEN requester_user_id = ? THEN target_user_id ELSE requester_user_id END
        FROM friendships WHERE status = 'accepted' AND (requester_user_id = ? OR target_user_id = ?)
      )
      GROUP BY u.id
      ORDER BY total_minutes DESC
    `).all(since, userId, userId, userId, userId);

    return c.json(rows);
  });

  return app;
}
