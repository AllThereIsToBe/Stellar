/**
 * Auth middleware — extracts and validates JWT from Authorization header.
 * Sets userId and username on the Hono context for downstream handlers.
 */

import type { Context, Next } from "hono";
import { verifyToken } from "../core/auth.js";

/** Require a valid JWT token. Returns 401 if missing or invalid. */
export async function requireAuth(c: Context, next: Next) {
  const header = c.req.header("Authorization");
  if (!header?.startsWith("Bearer ")) {
    return c.json({ error: "Missing authorization token" }, 401);
  }

  const token = header.slice(7);
  const payload = verifyToken(token);

  if (!payload) {
    return c.json({ error: "Invalid or expired token" }, 401);
  }

  c.set("userId", payload.userId);
  c.set("username", payload.username);
  await next();
}
