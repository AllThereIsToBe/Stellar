/**
 * Storage Adapter interface.
 * Defines the contract that all database backends must implement.
 * Currently: SQLite. Future: Postgres, MongoDB.
 */

import type {
  UserId,
  FocusSession,
  Material,
  MaterialChunk,
  CalendarSource,
  CalendarEvent,
  ChatMessage,
  ChatThreadId,
} from "@stellar/core";

/* ── User Operations ─────────────────────────────────── */

export interface UserRecord {
  readonly id: string;
  readonly username: string;
  readonly passwordSalt: string;
  readonly passwordHash: string;
  readonly createdAt: number;
}

/* ── Storage Adapter ─────────────────────────────────── */

export interface StorageAdapter {
  /** Initialize the database (create tables, run migrations) */
  initialize(): void;

  /* ── Auth ── */
  createUser(id: string, username: string, salt: string, hash: string): void;
  getUserByUsername(username: string): UserRecord | undefined;
  getUserById(id: string): UserRecord | undefined;

  /* ── State ── */
  getState(userId: string): string | undefined;
  setState(userId: string, stateJson: string): void;

  /* ── Focus Sessions ── */
  insertFocusSession(userId: string, session: FocusSession): void;
  getFocusSessions(userId: string, since?: number): readonly FocusSession[];

  /* ── Materials ── */
  insertMaterial(userId: string, material: Material): void;
  getMaterials(userId: string, courseId?: string): readonly Material[];
  updateMaterialStatus(id: string, status: string, extractedText?: string): void;

  /* ── Material Chunks ── */
  insertChunks(userId: string, chunks: readonly MaterialChunk[]): void;
  getChunks(courseId: string): readonly MaterialChunk[];
  getChunksByMaterial(materialId: string): readonly MaterialChunk[];

  /* ── Calendar ── */
  insertCalendarSource(userId: string, source: CalendarSource): void;
  getCalendarSources(userId: string): readonly CalendarSource[];
  upsertCalendarEvent(userId: string, event: CalendarEvent): void;
  getCalendarEvents(userId: string, from?: number, to?: number): readonly CalendarEvent[];

  /* ── Chat ── */
  insertChatMessage(userId: string, message: ChatMessage): void;
  getChatMessages(threadId: string, limit?: number): readonly ChatMessage[];
  getChatThreads(userId: string): readonly { threadId: string; title: string; courseId?: string; lastMessageAt: number }[];

  /* ── Provider Secrets ── */
  setProviderSecret(userId: string, providerId: string, apiKey: string, extraHeaders?: string): void;
  getProviderSecret(userId: string, providerId: string): { apiKey: string; extraHeaders: string } | undefined;
  getAllProviderSecrets(userId: string): ReadonlyMap<string, string>;

  /* ── Social ── */
  sendFriendRequest(requesterId: string, targetUsername: string): void;
  respondToFriendRequest(id: string, accept: boolean): void;
  getFriendships(userId: string): readonly { id: string; userId: string; username: string; status: string }[];
  getLeaderboard(userId: string, windowMs: number): readonly { userId: string; username: string; totalMinutes: number }[];

  /** Close the database connection */
  close(): void;
}
