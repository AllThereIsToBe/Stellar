/**
 * Default values and seed data for new installations.
 */

import type { AppSettings, AppState, FocusPreset, Tag } from "./types.js";
import { createId } from "./ids.js";

/** Default Pomodoro preset: 25min work / 5min break / 4 rounds */
export const DEFAULT_POMODORO: FocusPreset = {
  mode: "pomodoro",
  workMinutes: 25,
  breakMinutes: 5,
  rounds: 4,
};

/** Default Deep Work preset: 90min work / 15min break / 1 round */
export const DEFAULT_DEEP_WORK: FocusPreset = {
  mode: "deep",
  workMinutes: 90,
  breakMinutes: 15,
  rounds: 1,
};

/** Default Sprint preset: 15min work / 3min break / 3 rounds */
export const DEFAULT_SPRINT: FocusPreset = {
  mode: "sprint",
  workMinutes: 15,
  breakMinutes: 3,
  rounds: 3,
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "stellar-dark",
  fontSize: "medium",
  sidebarCollapsed: false,
  density: "comfortable",
  animationsEnabled: true,
  pomodoroPreset: DEFAULT_POMODORO,
  deepWorkPreset: DEFAULT_DEEP_WORK,
  sprintPreset: DEFAULT_SPRINT,
};

/** Starter tags every new user gets */
export function createDefaultTags(): Tag[] {
  return [
    { id: createId(), name: "Study", color: "#6366f1" },
    { id: createId(), name: "Homework", color: "#f43f5e" },
    { id: createId(), name: "Reading", color: "#14b8a6" },
    { id: createId(), name: "Practice", color: "#f59e0b" },
    { id: createId(), name: "Research", color: "#8b5cf6" },
    { id: createId(), name: "Review", color: "#ec4899" },
    { id: createId(), name: "Project", color: "#06b6d4" },
  ];
}

/** Create a fresh empty app state */
export function createEmptyState(): AppState {
  return {
    courses: [],
    tasks: [],
    flashcards: [],
    tags: createDefaultTags(),
    goals: [],
    focusSessions: [],
    providers: [],
    workflows: [],
    calendarSources: [],
    calendarEvents: [],
    settings: DEFAULT_SETTINGS,
  };
}
