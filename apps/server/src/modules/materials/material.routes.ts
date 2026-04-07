/**
 * Material routes — upload, process, and search course materials.
 * Supports PDF, images, and text files.
 */

import { Hono } from "hono";
import type Database from "better-sqlite3";
import { createId } from "@stellar/core";
import { chunkText, extractKeywords } from "@stellar/ai";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const UPLOAD_DIR = join(process.cwd(), "data", "uploads");

export function materialRoutes(db: Database.Database) {
  const app = new Hono();

  app.use("*", requireAuth);

  /** POST /upload — Upload a material file */
  app.post("/upload", async (c) => {
    const userId = c.get("userId") as string;
    const formData = await c.req.formData();
    const file = formData.get("file") as File | null;
    const courseId = formData.get("courseId") as string | null;

    if (!file || !courseId) {
      return c.json({ error: "File and courseId required" }, 400);
    }

    /* Save file to disk */
    if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });

    const id = createId();
    const ext = file.name.split(".").pop() ?? "bin";
    const filePath = join(UPLOAD_DIR, `${id}.${ext}`);
    const buffer = Buffer.from(await file.arrayBuffer());
    writeFileSync(filePath, buffer);

    /* Determine kind */
    let kind = "text";
    if (file.type.includes("pdf")) kind = "pdf";
    else if (file.type.startsWith("image/")) kind = "image";
    else if (file.type.startsWith("audio/")) kind = "audio";
    else if (file.type.startsWith("video/")) kind = "video";

    /* Insert material record */
    db.prepare(
      `INSERT INTO materials (id, user_id, course_id, name, kind, mime, path, size_bytes, processing_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    ).run(id, userId, courseId, file.name, kind, file.type, filePath, buffer.length);

    /* TODO: Queue async processing (PDF extraction, OCR, etc.) */
    /* For now, if it's a text file, process inline */
    if (kind === "text" || file.type.includes("text")) {
      const text = buffer.toString("utf-8");
      processTextMaterial(db, id, userId, courseId, text);
    }

    return c.json({ id, name: file.name, kind });
  });

  /** GET /list — List materials for a course */
  app.get("/list", (c) => {
    const userId = c.get("userId") as string;
    const courseId = c.req.query("courseId");

    let rows;
    if (courseId) {
      rows = db.prepare(
        "SELECT id, name, kind, mime, size_bytes, processing_status, created_at FROM materials WHERE user_id = ? AND course_id = ? ORDER BY created_at DESC"
      ).all(userId, courseId);
    } else {
      rows = db.prepare(
        "SELECT id, name, kind, mime, size_bytes, processing_status, created_at FROM materials WHERE user_id = ? ORDER BY created_at DESC"
      ).all(userId);
    }

    return c.json(rows);
  });

  /** GET /search — Search material chunks (BM25) */
  app.get("/search", (c) => {
    const userId = c.get("userId") as string;
    const query = c.req.query("q") ?? "";
    const courseId = c.req.query("courseId");

    if (!query) return c.json([]);

    /* Fetch chunks for the course or all */
    let chunks;
    if (courseId) {
      chunks = db.prepare(
        "SELECT * FROM material_chunks WHERE user_id = ? AND course_id = ?"
      ).all(userId, courseId) as Array<{ id: string; material_id: string; course_id: string; chunk_index: number; text: string; keywords_json: string }>;
    } else {
      chunks = db.prepare(
        "SELECT * FROM material_chunks WHERE user_id = ?"
      ).all(userId) as Array<{ id: string; material_id: string; course_id: string; chunk_index: number; text: string; keywords_json: string }>;
    }

    /* Convert to MaterialChunk shape and use BM25 */
    const materialChunks = chunks.map((c) => ({
      id: c.id,
      materialId: c.material_id as any,
      courseId: c.course_id as any,
      chunkIndex: c.chunk_index,
      text: c.text,
      keywords: JSON.parse(c.keywords_json) as string[],
    }));

    const { bm25Search } = require("@stellar/ai");
    const results = bm25Search(query, materialChunks).slice(0, 10);

    return c.json(results.map((r: any) => ({
      chunkId: r.chunk.id,
      materialId: r.chunk.materialId,
      text: r.chunk.text,
      score: r.score,
    })));
  });

  return app;
}

/** Process a text material — chunk, extract keywords, store in material_chunks */
function processTextMaterial(
  db: Database.Database,
  materialId: string,
  userId: string,
  courseId: string,
  text: string
) {
  const chunks = chunkText(text);

  const insertStmt = db.prepare(
    `INSERT INTO material_chunks (id, material_id, user_id, course_id, chunk_index, text, keywords_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const insertMany = db.transaction((items: typeof chunks) => {
    for (let i = 0; i < items.length; i++) {
      const chunk = items[i]!;
      const keywords = extractKeywords(chunk);
      insertStmt.run(createId(), materialId, userId, courseId, i, chunk, JSON.stringify(keywords));
    }
  });

  insertMany(chunks);

  db.prepare(
    "UPDATE materials SET processing_status = 'ready', extracted_text = ? WHERE id = ?"
  ).run(text, materialId);
}
