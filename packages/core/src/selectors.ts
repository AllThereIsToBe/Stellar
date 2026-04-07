/**
 * Pure selectors — derive computed views from AppState.
 * No side effects, no I/O. These are the "read" layer of the domain.
 */

import type {
  AppState,
  Course,
  CourseId,
  FocusSession,
  Tag,
  Task,
  TaskId,
  Goal,
} from "./types.js";

/* ── Time Window Helpers ─────────────────────────────── */

export type TimeWindow = "day" | "week" | "month" | "year" | "all";

/** Get the start timestamp for a given time window relative to now */
export function windowStart(window: TimeWindow, now: number = Date.now()): number {
  const d = new Date(now);
  switch (window) {
    case "day":
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    case "week": {
      const day = d.getDay();
      d.setDate(d.getDate() - day);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }
    case "month":
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    case "year":
      d.setMonth(0, 1);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    case "all":
      return 0;
  }
}

/* ── Focus Selectors ─────────────────────────────────── */

/** Filter sessions within a time window */
export function sessionsInWindow(
  sessions: readonly FocusSession[],
  window: TimeWindow
): readonly FocusSession[] {
  const start = windowStart(window);
  return sessions.filter((s) => s.startedAt >= start);
}

/** Total minutes focused in a time window */
export function totalFocusMinutes(
  sessions: readonly FocusSession[],
  window: TimeWindow
): number {
  return sessionsInWindow(sessions, window).reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );
}

/** Focus minutes grouped by course */
export function focusByCourse(
  sessions: readonly FocusSession[],
  courses: readonly Course[],
  window: TimeWindow
): readonly { course: Course; minutes: number }[] {
  const filtered = sessionsInWindow(sessions, window);
  const map = new Map<string, number>();

  for (const s of filtered) {
    if (s.courseId) {
      map.set(s.courseId, (map.get(s.courseId) ?? 0) + s.durationMinutes);
    }
  }

  return courses
    .map((course) => ({ course, minutes: map.get(course.id) ?? 0 }))
    .sort((a, b) => b.minutes - a.minutes);
}

/** Focus minutes grouped by tag */
export function focusByTag(
  sessions: readonly FocusSession[],
  tags: readonly Tag[],
  window: TimeWindow
): readonly { tag: Tag; minutes: number }[] {
  const filtered = sessionsInWindow(sessions, window);
  const map = new Map<string, number>();

  for (const s of filtered) {
    for (const tagId of s.tagIds) {
      map.set(tagId, (map.get(tagId) ?? 0) + s.durationMinutes);
    }
  }

  return tags
    .map((tag) => ({ tag, minutes: map.get(tag.id) ?? 0 }))
    .sort((a, b) => b.minutes - a.minutes);
}

/** Daily focus totals for the last N days (for chart data) */
export function dailyFocusTotals(
  sessions: readonly FocusSession[],
  days: number = 30
): readonly { date: string; minutes: number }[] {
  const now = new Date();
  const result: { date: string; minutes: number }[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0]!;
    const dayStart = new Date(dateStr).getTime();
    const dayEnd = dayStart + 86400000;

    const minutes = sessions
      .filter((s) => s.startedAt >= dayStart && s.startedAt < dayEnd)
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    result.push({ date: dateStr, minutes });
  }

  return result;
}

/* ── Task Selectors ──────────────────────────────────── */

/** Score a task for smart prioritization (higher = more urgent) */
export function taskUrgencyScore(task: Task): number {
  let score = 0;

  /* Priority weight */
  const priorityWeights: Record<string, number> = {
    urgent: 100,
    high: 60,
    medium: 30,
    low: 10,
  };
  score += priorityWeights[task.priority] ?? 0;

  /* Due date proximity bonus */
  if (task.dueDate) {
    const daysUntilDue = Math.max(
      0,
      (new Date(task.dueDate).getTime() - Date.now()) / 86400000
    );
    if (daysUntilDue <= 1) score += 80;
    else if (daysUntilDue <= 3) score += 50;
    else if (daysUntilDue <= 7) score += 20;
  }

  /* Overdue penalty */
  if (task.dueDate && new Date(task.dueDate).getTime() < Date.now()) {
    score += 120;
  }

  return score;
}

/** Get tasks sorted by urgency (most urgent first) */
export function tasksByUrgency(tasks: readonly Task[]): readonly Task[] {
  return [...tasks]
    .filter((t) => t.status !== "done" && t.status !== "archived")
    .sort((a, b) => taskUrgencyScore(b) - taskUrgencyScore(a));
}

/** Tasks grouped by status for kanban board */
export function tasksByStatus(tasks: readonly Task[]) {
  return {
    todo: tasks.filter((t) => t.status === "todo"),
    in_progress: tasks.filter((t) => t.status === "in_progress"),
    done: tasks.filter((t) => t.status === "done"),
  };
}

/** Tasks due today */
export function tasksDueToday(tasks: readonly Task[]): readonly Task[] {
  const today = new Date().toISOString().split("T")[0];
  return tasks.filter(
    (t) => t.dueDate === today && t.status !== "done" && t.status !== "archived"
  );
}

/* ── Goal Selectors ──────────────────────────────────── */

/** Compute progress toward a weekly goal */
export function goalProgress(
  goal: Goal,
  sessions: readonly FocusSession[]
): { current: number; target: number; percent: number } {
  const weekSessions = sessionsInWindow(sessions, "week");
  let current = 0;

  for (const s of weekSessions) {
    const matchesCourse = goal.courseId && s.courseId === goal.courseId;
    const matchesTag = goal.tagIds.some((id) => s.tagIds.includes(id));
    if (matchesCourse || matchesTag) {
      current += s.durationMinutes;
    }
  }

  return {
    current,
    target: goal.targetMinutesPerWeek,
    percent: Math.min(100, Math.round((current / goal.targetMinutesPerWeek) * 100)),
  };
}

/* ── Suggestion Engine ───────────────────────────────── */

export interface FocusSuggestion {
  readonly type: "course" | "task";
  readonly label: string;
  readonly reason: string;
  readonly courseId?: CourseId;
  readonly taskId?: TaskId;
}

/** Suggest what the user should focus on next */
export function suggestNextFocus(state: AppState): readonly FocusSuggestion[] {
  const suggestions: FocusSuggestion[] = [];

  /* Suggest urgent tasks */
  const urgent = tasksByUrgency(state.tasks).slice(0, 3);
  for (const task of urgent) {
    suggestions.push({
      type: "task",
      label: task.title,
      reason: task.dueDate
        ? `Due ${task.dueDate}, ${task.priority} priority`
        : `${task.priority} priority`,
      courseId: task.courseId,
      taskId: task.id,
    });
  }

  /* Suggest neglected courses (least focus this week) */
  const courseMinutes = focusByCourse(state.focusSessions, state.courses, "week");
  const neglected = courseMinutes
    .filter((c) => c.minutes < 30)
    .slice(0, 2);

  for (const { course, minutes } of neglected) {
    suggestions.push({
      type: "course",
      label: course.name,
      reason: minutes === 0
        ? "No focus time this week"
        : `Only ${minutes} min this week`,
      courseId: course.id,
    });
  }

  return suggestions;
}
