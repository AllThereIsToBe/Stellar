/**
 * Database schema definition.
 * Uses raw SQL for better-sqlite3 compatibility.
 * All tables use parameterized queries — no string interpolation.
 */

/** SQL statements to create all tables */
export const CREATE_TABLES = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
  );

  CREATE TABLE IF NOT EXISTS user_state (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    state_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
  );

  CREATE TABLE IF NOT EXISTS focus_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id TEXT,
    task_id TEXT,
    mode TEXT NOT NULL CHECK(mode IN ('pomodoro', 'deep', 'sprint')),
    duration_min INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at INTEGER,
    tag_ids_json TEXT NOT NULL DEFAULT '[]',
    note TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS materials (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL,
    lesson_ids_json TEXT NOT NULL DEFAULT '[]',
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('pdf', 'image', 'audio', 'video', 'text', 'url')),
    mime TEXT NOT NULL DEFAULT '',
    path TEXT NOT NULL DEFAULT '',
    size_bytes INTEGER NOT NULL DEFAULT 0,
    tags_json TEXT NOT NULL DEFAULT '[]',
    extracted_text TEXT,
    processing_status TEXT NOT NULL DEFAULT 'pending'
      CHECK(processing_status IN ('pending', 'processing', 'ready', 'error')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
  );

  CREATE TABLE IF NOT EXISTS material_chunks (
    id TEXT PRIMARY KEY,
    material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    course_id TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    text TEXT NOT NULL,
    keywords_json TEXT NOT NULL DEFAULT '[]',
    embedding_blob BLOB
  );

  CREATE TABLE IF NOT EXISTS calendar_sources (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('ics_url', 'ics_file', 'manual')),
    origin TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
  );

  CREATE TABLE IF NOT EXISTS calendar_events (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL REFERENCES calendar_sources(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    external_id TEXT,
    title TEXT NOT NULL,
    start_at INTEGER NOT NULL,
    end_at INTEGER NOT NULL,
    location TEXT,
    description TEXT,
    course_hint TEXT,
    tags_json TEXT NOT NULL DEFAULT '[]'
  );

  CREATE TABLE IF NOT EXISTS friendships (
    id TEXT PRIMARY KEY,
    requester_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK(status IN ('pending', 'accepted', 'declined')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
    responded_at INTEGER,
    UNIQUE(requester_user_id, target_user_id)
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    thread_id TEXT NOT NULL,
    course_id TEXT,
    role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    citations_json TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
  );

  CREATE TABLE IF NOT EXISTS provider_secrets (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_id TEXT NOT NULL,
    api_key TEXT NOT NULL,
    extra_headers_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
    PRIMARY KEY (user_id, provider_id)
  );

  CREATE INDEX IF NOT EXISTS idx_focus_sessions_user ON focus_sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_focus_sessions_started ON focus_sessions(started_at);
  CREATE INDEX IF NOT EXISTS idx_materials_user_course ON materials(user_id, course_id);
  CREATE INDEX IF NOT EXISTS idx_material_chunks_course ON material_chunks(course_id);
  CREATE INDEX IF NOT EXISTS idx_calendar_events_user ON calendar_events(user_id);
  CREATE INDEX IF NOT EXISTS idx_chat_messages_thread ON chat_messages(thread_id);
`;
