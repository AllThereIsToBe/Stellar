/**
 * Core domain types for Stellar.
 * Pure type definitions — no runtime code, no I/O.
 * Every entity in the system is defined here.
 */

/* ── Identifiers ─────────────────────────────────────── */

/** Branded string type for type-safe IDs */
export type Id<T extends string = string> = string & { readonly __brand: T };

export type UserId = Id<"User">;
export type CourseId = Id<"Course">;
export type TaskId = Id<"Task">;
export type FlashcardId = Id<"Flashcard">;
export type TagId = Id<"Tag">;
export type GoalId = Id<"Goal">;
export type MaterialId = Id<"Material">;
export type ChatThreadId = Id<"ChatThread">;
export type ChatMessageId = Id<"ChatMessage">;
export type ProviderId = Id<"Provider">;
export type WorkflowId = Id<"Workflow">;
export type CalendarSourceId = Id<"CalendarSource">;
export type CalendarEventId = Id<"CalendarEvent">;
export type FocusSessionId = Id<"FocusSession">;
export type LessonId = Id<"Lesson">;
export type NoteId = Id<"Note">;

/* ── User ────────────────────────────────────────────── */

export interface User {
  readonly id: UserId;
  readonly username: string;
  readonly createdAt: number;
}

/* ── Courses ─────────────────────────────────────────── */

export interface Course {
  readonly id: CourseId;
  readonly name: string;
  readonly code: string;
  readonly color: string;
  readonly icon: string;
  readonly semester: string;
  readonly lessons: readonly Lesson[];
  readonly notes: readonly Note[];
  readonly chatThreads: readonly ChatThread[];
}

export interface Lesson {
  readonly id: LessonId;
  readonly title: string;
  readonly date: string;
  readonly summary: string;
  readonly materialIds: readonly MaterialId[];
}

export interface Note {
  readonly id: NoteId;
  readonly title: string;
  readonly content: string;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly courseId: CourseId;
  readonly lessonId?: LessonId;
}

/* ── Tasks ───────────────────────────────────────────── */

export type TaskStatus = "todo" | "in_progress" | "done" | "archived";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type EnergyLevel = "low" | "medium" | "high";

export interface Task {
  readonly id: TaskId;
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly energyLevel: EnergyLevel;
  readonly dueDate?: string;
  readonly estimatedMinutes?: number;
  readonly courseId?: CourseId;
  readonly tagIds: readonly TagId[];
  readonly createdAt: number;
  readonly completedAt?: number;
}

/* ── Focus ───────────────────────────────────────────── */

export type FocusMode = "pomodoro" | "deep" | "sprint";

export interface FocusSession {
  readonly id: FocusSessionId;
  readonly mode: FocusMode;
  readonly durationMinutes: number;
  readonly startedAt: number;
  readonly endedAt?: number;
  readonly courseId?: CourseId;
  readonly taskId?: TaskId;
  readonly tagIds: readonly TagId[];
  readonly note: string;
}

export interface FocusPreset {
  readonly mode: FocusMode;
  readonly workMinutes: number;
  readonly breakMinutes: number;
  readonly rounds: number;
}

/* ── Flashcards (SM-2 Spaced Repetition) ─────────────── */

export type FlashcardStatus = "new" | "learning" | "review" | "suspended";

export interface Flashcard {
  readonly id: FlashcardId;
  readonly front: string;
  readonly back: string;
  readonly courseId?: CourseId;
  readonly tagIds: readonly TagId[];
  readonly status: FlashcardStatus;
  /** SM-2 easiness factor (default 2.5) */
  readonly easeFactor: number;
  /** Current interval in days */
  readonly interval: number;
  /** Number of consecutive correct reviews */
  readonly repetitions: number;
  /** Next review date as ISO string */
  readonly nextReview: string;
  readonly createdAt: number;
  readonly lastReviewedAt?: number;
}

/** User's self-rating after reviewing a card (SM-2 quality 0-5) */
export type ReviewRating = 0 | 1 | 2 | 3 | 4 | 5;

/* ── Tags & Goals ────────────────────────────────────── */

export interface Tag {
  readonly id: TagId;
  readonly name: string;
  readonly color: string;
}

export interface Goal {
  readonly id: GoalId;
  readonly name: string;
  readonly targetMinutesPerWeek: number;
  readonly tagIds: readonly TagId[];
  readonly courseId?: CourseId;
}

/* ── Materials ───────────────────────────────────────── */

export type MaterialKind = "pdf" | "image" | "audio" | "video" | "text" | "url";
export type ProcessingStatus = "pending" | "processing" | "ready" | "error";

export interface Material {
  readonly id: MaterialId;
  readonly name: string;
  readonly kind: MaterialKind;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly courseId: CourseId;
  readonly lessonIds: readonly LessonId[];
  readonly tags: readonly string[];
  readonly extractedText?: string;
  readonly processingStatus: ProcessingStatus;
  readonly createdAt: number;
}

export interface MaterialChunk {
  readonly id: string;
  readonly materialId: MaterialId;
  readonly courseId: CourseId;
  readonly chunkIndex: number;
  readonly text: string;
  readonly keywords: readonly string[];
  /** Optional embedding vector for semantic search */
  readonly embedding?: readonly number[];
}

/* ── Chat ────────────────────────────────────────────── */

export type ChatRole = "user" | "assistant" | "system";

export interface ChatThread {
  readonly id: ChatThreadId;
  readonly title: string;
  readonly courseId?: CourseId;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface ChatMessage {
  readonly id: ChatMessageId;
  readonly threadId: ChatThreadId;
  readonly role: ChatRole;
  readonly content: string;
  readonly citations?: readonly Citation[];
  readonly createdAt: number;
}

export interface Citation {
  readonly materialId: MaterialId;
  readonly materialName: string;
  readonly chunkIndex: number;
  readonly excerpt: string;
  readonly relevanceScore: number;
}

/* ── AI Providers ────────────────────────────────────── */

export type ProviderKind =
  | "openai"
  | "anthropic"
  | "deepseek"
  | "gemini"
  | "xai"
  | "ollama"
  | "openai_compatible";

export interface AIProvider {
  readonly id: ProviderId;
  readonly name: string;
  readonly kind: ProviderKind;
  readonly baseUrl: string;
  readonly model: string;
  readonly capabilities: readonly ProviderCapability[];
  readonly enabled: boolean;
}

export type ProviderCapability =
  | "chat"
  | "embedding"
  | "vision"
  | "audio"
  | "function_calling"
  | "streaming";

/* ── Workflows ───────────────────────────────────────── */

export interface Workflow {
  readonly id: WorkflowId;
  readonly name: string;
  readonly description: string;
  readonly steps: readonly WorkflowStep[];
}

export interface WorkflowStep {
  readonly name: string;
  readonly providerId: ProviderId;
  readonly systemPrompt: string;
  readonly userPromptTemplate: string;
  readonly outputKey: string;
}

/* ── Calendar ────────────────────────────────────────── */

export type CalendarSourceKind = "ics_url" | "ics_file" | "manual";

export interface CalendarSource {
  readonly id: CalendarSourceId;
  readonly name: string;
  readonly kind: CalendarSourceKind;
  readonly origin: string;
  readonly createdAt: number;
}

export interface CalendarEvent {
  readonly id: CalendarEventId;
  readonly sourceId: CalendarSourceId;
  readonly externalId?: string;
  readonly title: string;
  readonly startAt: number;
  readonly endAt: number;
  readonly location?: string;
  readonly description?: string;
  readonly courseHint?: string;
  readonly tags: readonly string[];
}

/* ── Social ──────────────────────────────────────────── */

export type FriendshipStatus = "pending" | "accepted" | "declined";

export interface Friendship {
  readonly requesterId: UserId;
  readonly targetId: UserId;
  readonly status: FriendshipStatus;
  readonly createdAt: number;
}

export interface LeaderboardEntry {
  readonly userId: UserId;
  readonly username: string;
  readonly totalMinutes: number;
  readonly rank: number;
}

/* ── App State ───────────────────────────────────────── */

export interface AppSettings {
  readonly theme: "stellar-dark" | "stellar-light" | "stellar-rose" | "stellar-oled";
  readonly fontSize: "small" | "medium" | "large";
  readonly sidebarCollapsed: boolean;
  readonly density: "compact" | "comfortable";
  readonly animationsEnabled: boolean;
  readonly pomodoroPreset: FocusPreset;
  readonly deepWorkPreset: FocusPreset;
  readonly sprintPreset: FocusPreset;
}

/** The complete client-side application state */
export interface AppState {
  readonly courses: readonly Course[];
  readonly tasks: readonly Task[];
  readonly flashcards: readonly Flashcard[];
  readonly tags: readonly Tag[];
  readonly goals: readonly Goal[];
  readonly focusSessions: readonly FocusSession[];
  readonly providers: readonly AIProvider[];
  readonly workflows: readonly Workflow[];
  readonly calendarSources: readonly CalendarSource[];
  readonly calendarEvents: readonly CalendarEvent[];
  readonly settings: AppSettings;
}
