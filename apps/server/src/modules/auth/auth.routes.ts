/**
 * Auth routes — register and login.
 * Passwords hashed with scrypt. Tokens issued as JWT.
 */

import { Hono } from "hono";
import { z } from "zod";
import type Database from "better-sqlite3";
import { createId } from "@stellar/core";
import { hashPassword, verifyPassword, createToken } from "../../core/auth.js";

const authSchema = z.object({
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(6).max(128),
});

export function authRoutes(db: Database.Database) {
  const app = new Hono();

  /** POST /register — Create a new account */
  app.post("/register", async (c) => {
    const body = await c.req.json();
    const parsed = authSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "Invalid input", details: parsed.error.flatten() }, 400);
    }

    const { username, password } = parsed.data;

    /* Check if username is taken */
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
    if (existing) {
      return c.json({ error: "Username already taken" }, 409);
    }

    const id = createId();
    const { salt, hash } = hashPassword(password);

    db.prepare("INSERT INTO users (id, username, password_salt, password_hash) VALUES (?, ?, ?, ?)").run(
      id, username, salt, hash
    );

    /* Initialize empty state */
    db.prepare("INSERT INTO user_state (user_id, state_json) VALUES (?, ?)").run(id, "{}");

    const token = createToken(id, username);
    return c.json({ token, userId: id });
  });

  /** POST /login — Authenticate and get a token */
  app.post("/login", async (c) => {
    const body = await c.req.json();
    const parsed = authSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "Invalid input" }, 400);
    }

    const { username, password } = parsed.data;

    const user = db
      .prepare("SELECT id, password_salt, password_hash FROM users WHERE username = ?")
      .get(username) as { id: string; password_salt: string; password_hash: string } | undefined;

    if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
      return c.json({ error: "Invalid credentials" }, 401);
    }

    const token = createToken(user.id, username);
    return c.json({ token, userId: user.id });
  });

  return app;
}
