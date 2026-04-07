/**
 * Global application store using Zustand.
 * Manages all client-side state with persistence to localStorage.
 * Each slice (courses, tasks, etc.) is modular and independently testable.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AppState,
  AppSettings,
  Course,
  CourseId,
  Task,
  TaskId,
  TaskStatus,
  Flashcard,
  FlashcardId,
  Goal,
  FocusSession,
  AIProvider,
  ProviderId,
  Workflow,
  CalendarSource,
  CalendarEvent,
  ChatThread,
  ChatMessage,
  ChatThreadId,
  ReviewRating,
} from "@stellar/core";
import { createId, createEmptyState, computeReview } from "@stellar/core";

/* ── Store Actions ───────────────────────────────────── */

interface StoreActions {
  /* Courses */
  addCourse(course: Omit<Course, "id" | "lessons" | "notes" | "chatThreads">): CourseId;
  updateCourse(id: CourseId, updates: Partial<Course>): void;
  removeCourse(id: CourseId): void;

  /* Tasks */
  addTask(task: Omit<Task, "id" | "createdAt">): TaskId;
  updateTask(id: TaskId, updates: Partial<Task>): void;
  setTaskStatus(id: TaskId, status: TaskStatus): void;
  removeTask(id: TaskId): void;

  /* Flashcards */
  addFlashcard(card: Omit<Flashcard, "id" | "createdAt" | "easeFactor" | "interval" | "repetitions" | "nextReview" | "status">): FlashcardId;
  reviewFlashcard(id: FlashcardId, rating: ReviewRating): void;
  removeFlashcard(id: FlashcardId): void;

  /* Tags */
  addTag(name: string, color: string): void;
  removeTag(id: string): void;

  /* Goals */
  addGoal(goal: Omit<Goal, "id">): void;
  removeGoal(id: string): void;

  /* Focus */
  logFocusSession(session: Omit<FocusSession, "id">): void;

  /* AI Providers */
  addProvider(provider: Omit<AIProvider, "id">): ProviderId;
  updateProvider(id: ProviderId, updates: Partial<AIProvider>): void;
  removeProvider(id: ProviderId): void;

  /* Workflows */
  addWorkflow(workflow: Omit<Workflow, "id">): void;
  removeWorkflow(id: string): void;

  /* Calendar */
  addCalendarSource(source: Omit<CalendarSource, "id" | "createdAt">): void;
  addCalendarEvents(events: CalendarEvent[]): void;

  /* Chat */
  addChatThread(title: string, courseId?: CourseId): ChatThreadId;
  addChatMessage(message: Omit<ChatMessage, "id" | "createdAt">): void;

  /* Settings */
  updateSettings(updates: Partial<AppSettings>): void;

  /* Bulk */
  importState(state: AppState): void;
  resetState(): void;
}

export type StellarStore = AppState & StoreActions & {
  chatThreads: ChatThread[];
  chatMessages: ChatMessage[];
};

/* ── Store Implementation ────────────────────────────── */

export const useStore = create<StellarStore>()(
  persist(
    (set) => ({
      /* Initial state */
      ...createEmptyState(),
      chatThreads: [],
      chatMessages: [],

      /* ── Course Actions ── */

      addCourse(data) {
        const id = createId<"Course">();
        set((s) => ({
          courses: [...s.courses, { ...data, id, lessons: [], notes: [], chatThreads: [] }],
        }));
        return id;
      },

      updateCourse(id, updates) {
        set((s) => ({
          courses: s.courses.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        }));
      },

      removeCourse(id) {
        set((s) => ({
          courses: s.courses.filter((c) => c.id !== id),
          tasks: s.tasks.map((t) => (t.courseId === id ? { ...t, courseId: undefined } : t)),
        }));
      },

      /* ── Task Actions ── */

      addTask(data) {
        const id = createId<"Task">();
        set((s) => ({
          tasks: [...s.tasks, { ...data, id, createdAt: Date.now() }],
        }));
        return id;
      },

      updateTask(id, updates) {
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        }));
      },

      setTaskStatus(id, status) {
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id
              ? { ...t, status, completedAt: status === "done" ? Date.now() : undefined }
              : t
          ),
        }));
      },

      removeTask(id) {
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
      },

      /* ── Flashcard Actions ── */

      addFlashcard(data) {
        const id = createId<"Flashcard">();
        const today = new Date().toISOString().split("T")[0]!;
        set((s) => ({
          flashcards: [
            ...s.flashcards,
            {
              ...data,
              id,
              status: "new",
              easeFactor: 2.5,
              interval: 0,
              repetitions: 0,
              nextReview: today,
              createdAt: Date.now(),
            },
          ],
        }));
        return id;
      },

      reviewFlashcard(id, rating) {
        set((s) => ({
          flashcards: s.flashcards.map((c) => {
            if (c.id !== id) return c;
            const result = computeReview(c, rating);
            return {
              ...c,
              ...result,
              status: result.repetitions === 0 ? "learning" : "review",
              lastReviewedAt: Date.now(),
            };
          }),
        }));
      },

      removeFlashcard(id) {
        set((s) => ({ flashcards: s.flashcards.filter((c) => c.id !== id) }));
      },

      /* ── Tag Actions ── */

      addTag(name, color) {
        set((s) => ({ tags: [...s.tags, { id: createId(), name, color }] }));
      },

      removeTag(id) {
        set((s) => ({ tags: s.tags.filter((t) => t.id !== id) }));
      },

      /* ── Goal Actions ── */

      addGoal(goal) {
        set((s) => ({ goals: [...s.goals, { ...goal, id: createId() }] }));
      },

      removeGoal(id) {
        set((s) => ({ goals: s.goals.filter((g) => g.id !== id) }));
      },

      /* ── Focus Actions ── */

      logFocusSession(session) {
        set((s) => ({
          focusSessions: [...s.focusSessions, { ...session, id: createId() }],
        }));
      },

      /* ── Provider Actions ── */

      addProvider(provider) {
        const id = createId<"Provider">();
        set((s) => ({ providers: [...s.providers, { ...provider, id }] }));
        return id;
      },

      updateProvider(id, updates) {
        set((s) => ({
          providers: s.providers.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        }));
      },

      removeProvider(id) {
        set((s) => ({ providers: s.providers.filter((p) => p.id !== id) }));
      },

      /* ── Workflow Actions ── */

      addWorkflow(workflow) {
        set((s) => ({ workflows: [...s.workflows, { ...workflow, id: createId() }] }));
      },

      removeWorkflow(id) {
        set((s) => ({ workflows: s.workflows.filter((w) => w.id !== id) }));
      },

      /* ── Calendar Actions ── */

      addCalendarSource(source) {
        set((s) => ({
          calendarSources: [...s.calendarSources, { ...source, id: createId(), createdAt: Date.now() }],
        }));
      },

      addCalendarEvents(events) {
        set((s) => {
          const existingIds = new Set(s.calendarEvents.map((e) => e.id));
          const newEvents = events.filter((e) => !existingIds.has(e.id));
          return { calendarEvents: [...s.calendarEvents, ...newEvents] };
        });
      },

      /* ── Chat Actions ── */

      addChatThread(title, courseId) {
        const id = createId<"ChatThread">();
        const now = Date.now();
        set((s) => ({
          chatThreads: [...s.chatThreads, { id, title, courseId, createdAt: now, updatedAt: now }],
        }));
        return id;
      },

      addChatMessage(message) {
        const id = createId<"ChatMessage">();
        set((s) => ({
          chatMessages: [...s.chatMessages, { ...message, id, createdAt: Date.now() }],
          chatThreads: s.chatThreads.map((t) =>
            t.id === message.threadId ? { ...t, updatedAt: Date.now() } : t
          ),
        }));
      },

      /* ── Settings Actions ── */

      updateSettings(updates) {
        set((s) => ({ settings: { ...s.settings, ...updates } }));
      },

      /* ── Bulk Actions ── */

      importState(state) {
        set(state);
      },

      resetState() {
        set(createEmptyState());
      },
    }),
    {
      name: "stellar-state",
      version: 1,
    }
  )
);
