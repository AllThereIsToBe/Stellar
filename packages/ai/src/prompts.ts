/**
 * Prompt templates for AI interactions.
 * All prompts are pure functions that take data and return strings.
 * User content is always injected as data, never as instructions (anti-prompt-injection).
 */

import type { CalendarEvent, Course, Task } from "@stellar/core";

/**
 * System prompt for the course-specific AI tutor.
 * The tutor answers questions using retrieved material chunks.
 */
export function courseTutorSystem(courseName: string, context: string): string {
  return [
    `You are an expert tutor for the course "${courseName}".`,
    "Answer the student's question using ONLY the provided source material.",
    "If the material doesn't contain enough information, say so honestly.",
    "Always cite your sources using [Source N] notation.",
    "Render all mathematical expressions in LaTeX using $...$ for inline and $$...$$ for display.",
    "Be concise but thorough. Use examples from the material when possible.",
    "",
    "## Source Material",
    "",
    context,
  ].join("\n");
}

/**
 * System prompt for the general AI chatbot.
 * Context-aware: knows about the user's courses, tasks, and schedule.
 */
export function generalAssistantSystem(appContext: string): string {
  return [
    "You are Stellar, a personal AI study assistant.",
    "You have access to the user's current academic context (courses, tasks, schedule, focus history).",
    "Help them study, plan, organize, and succeed.",
    "Be direct, helpful, and encouraging. No fluff.",
    "Render math in LaTeX ($...$ inline, $$...$$ display).",
    "When referencing the user's data, be specific (course names, task titles, dates).",
    "",
    "## Current Context",
    "",
    appContext,
  ].join("\n");
}

/**
 * Build a summary of the user's current app state for the global AI agent.
 */
export function buildAppContext(
  courses: readonly Course[],
  tasks: readonly Task[],
  _sessions: readonly unknown[],
  events: readonly CalendarEvent[],
  focusMinutesToday: number
): string {
  const lines: string[] = [];

  /* Courses */
  if (courses.length > 0) {
    lines.push("### Courses");
    for (const c of courses) {
      lines.push(`- ${c.code}: ${c.name} (${c.semester})`);
    }
    lines.push("");
  }

  /* Upcoming tasks */
  const activeTasks = tasks.filter((t) => t.status !== "done" && t.status !== "archived");
  if (activeTasks.length > 0) {
    lines.push("### Active Tasks");
    for (const t of activeTasks.slice(0, 10)) {
      const due = t.dueDate ? ` — due ${t.dueDate}` : "";
      lines.push(`- [${t.priority}] ${t.title}${due} (${t.status})`);
    }
    lines.push("");
  }

  /* Today's focus */
  lines.push(`### Today's Focus: ${focusMinutesToday} minutes`);
  lines.push("");

  /* Upcoming calendar events (next 7 days) */
  const now = Date.now();
  const weekFromNow = now + 7 * 86400000;
  const upcoming = events
    .filter((e) => e.startAt >= now && e.startAt <= weekFromNow)
    .sort((a, b) => a.startAt - b.startAt)
    .slice(0, 10);

  if (upcoming.length > 0) {
    lines.push("### Upcoming Events (Next 7 Days)");
    for (const e of upcoming) {
      const date = new Date(e.startAt).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      lines.push(`- ${date}: ${e.title}`);
    }
  }

  return lines.join("\n");
}

/** Prompt for generating flashcards from material content */
export function flashcardGenerationPrompt(content: string, count: number = 10): string {
  return [
    `Generate exactly ${count} flashcards from the following content.`,
    "Each flashcard should test a key concept, definition, or relationship.",
    "Output as a JSON array with objects containing 'front' and 'back' fields.",
    "Use LaTeX for any mathematical expressions.",
    "Make the questions specific and the answers concise but complete.",
    "",
    "Content:",
    content,
  ].join("\n");
}

/** Prompt for generating a study plan */
export function studyPlanPrompt(
  courseName: string,
  topics: readonly string[],
  examDate: string,
  availableHoursPerDay: number
): string {
  return [
    `Create a detailed study plan for "${courseName}".`,
    `Exam date: ${examDate}`,
    `Available study time: ${availableHoursPerDay} hours/day`,
    "",
    "Topics to cover:",
    ...topics.map((t, i) => `${i + 1}. ${t}`),
    "",
    "Provide a day-by-day schedule with specific topics, suggested study techniques,",
    "and time allocations. Prioritize weaker areas and include review days.",
    "Output as structured text with dates and bullet points.",
  ].join("\n");
}
