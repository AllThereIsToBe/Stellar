/**
 * Chat routes — streaming AI responses via Server-Sent Events.
 * Supports both general chat and course-specific RAG chat.
 */

import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { z } from "zod";
import type Database from "better-sqlite3";
import { createId } from "@stellar/core";
import { requireAuth } from "../../middleware/auth.middleware.js";

const chatSchema = z.object({
  threadId: z.string(),
  content: z.string().min(1).max(100000),
  courseId: z.string().optional(),
});

export function chatRoutes(db: Database.Database) {
  const app = new Hono();

  app.use("*", requireAuth);

  /** POST /stream — Stream a chat response via SSE */
  app.post("/stream", async (c) => {
    const userId = c.get("userId") as string;
    const body = await c.req.json();
    const parsed = chatSchema.safeParse(body);

    if (!parsed.success) {
      return c.json({ error: "Invalid chat data" }, 400);
    }

    const { threadId, content, courseId } = parsed.data;

    /* Save user message */
    const msgId = createId();
    db.prepare(
      "INSERT INTO chat_messages (id, user_id, thread_id, course_id, role, content) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(msgId, userId, threadId, courseId ?? null, "user", content);

    /* Stream response via SSE */
    return streamSSE(c, async (stream) => {
      try {
        /* TODO: Wire to AI provider runtime for real streaming */
        /* For now, send a placeholder response */
        const response = `I received your message: "${content.slice(0, 100)}". AI providers need to be configured in Settings to get real responses. Once configured, I'll use RAG to answer from your course materials with full citations.`;

        /* Simulate streaming by sending word by word */
        const words = response.split(" ");
        let accumulated = "";

        for (const word of words) {
          accumulated += (accumulated ? " " : "") + word;
          await stream.writeSSE({
            data: JSON.stringify({ delta: word + " " }),
            event: "message",
          });
          await stream.sleep(30);
        }

        /* Save assistant message */
        const assistantMsgId = createId();
        db.prepare(
          "INSERT INTO chat_messages (id, user_id, thread_id, course_id, role, content) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(assistantMsgId, userId, threadId, courseId ?? null, "assistant", accumulated);

        await stream.writeSSE({ data: "[DONE]", event: "message" });
      } catch (err) {
        await stream.writeSSE({
          data: JSON.stringify({ error: "Stream error" }),
          event: "error",
        });
      }
    });
  });

  /** GET /threads — List chat threads */
  app.get("/threads", (c) => {
    const userId = c.get("userId") as string;

    const rows = db.prepare(`
      SELECT DISTINCT thread_id, course_id,
        MIN(created_at) as first_msg,
        MAX(created_at) as last_msg,
        (SELECT content FROM chat_messages cm2 WHERE cm2.thread_id = cm.thread_id AND cm2.role = 'user' ORDER BY created_at ASC LIMIT 1) as title
      FROM chat_messages cm
      WHERE user_id = ?
      GROUP BY thread_id
      ORDER BY last_msg DESC
    `).all(userId);

    return c.json(rows);
  });

  /** GET /messages/:threadId — Get messages for a thread */
  app.get("/messages/:threadId", (c) => {
    const userId = c.get("userId") as string;
    const threadId = c.req.param("threadId");

    const rows = db.prepare(
      "SELECT * FROM chat_messages WHERE user_id = ? AND thread_id = ? ORDER BY created_at ASC"
    ).all(userId, threadId);

    return c.json(rows);
  });

  return app;
}
