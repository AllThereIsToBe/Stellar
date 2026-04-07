/**
 * Database initialization — creates SQLite database and runs schema.
 * Uses better-sqlite3 with WAL mode and foreign keys.
 */

import Database from "better-sqlite3";
import { existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { CREATE_TABLES } from "@stellar/db";

const DB_PATH = process.env.DB_PATH ?? join(process.cwd(), "data", "stellar.sqlite");

/**
 * Initialize the SQLite database.
 * Creates the data directory and tables if they don't exist.
 */
export function initializeDatabase(): Database.Database {
  const dir = dirname(DB_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(CREATE_TABLES);

  console.log(`Database initialized at ${DB_PATH}`);
  return db;
}
