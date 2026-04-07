/**
 * App shell — sidebar navigation + routed content area.
 * All feature routes are lazy-loaded for optimal code splitting.
 */

import { Suspense, lazy, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { Sidebar } from "@/components/Sidebar";
import { useStore } from "@/lib/store";

/* Lazy-loaded feature pages */
const FocusPage = lazy(() => import("@/features/focus/FocusPage"));
const ChatPage = lazy(() => import("@/features/chat/ChatPage"));
const CoursesPage = lazy(() => import("@/features/courses/CoursesPage"));
const TasksPage = lazy(() => import("@/features/tasks/TasksPage"));
const FlashcardsPage = lazy(() => import("@/features/flashcards/FlashcardsPage"));
const CalendarPage = lazy(() => import("@/features/calendar/CalendarPage"));
const AnalyticsPage = lazy(() => import("@/features/analytics/AnalyticsPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));
const SocialPage = lazy(() => import("@/features/social/SocialPage"));

/** Loading fallback for lazy-loaded routes */
function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[hsl(var(--primary))] border-t-transparent" />
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading...</p>
      </div>
    </div>
  );
}

export function App() {
  const theme = useStore((s) => s.settings.theme);
  const navigate = useNavigate();

  /* Apply theme to document */
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "stellar-dark" || theme === "stellar-oled") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  /* Keyboard shortcuts for navigation */
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      /* Only trigger on bare letter keys (no modifier except Shift) */
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      /* Don't trigger when typing in inputs */
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.target as HTMLElement).isContentEditable) return;

      const shortcuts: Record<string, string> = {
        f: "/focus",
        c: "/chat",
        l: "/courses",
        t: "/tasks",
        r: "/flashcards",
        k: "/calendar",
        a: "/analytics",
        s: "/social",
      };

      const path = shortcuts[e.key.toLowerCase()];
      if (path) {
        e.preventDefault();
        navigate(path);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Navigate to="/focus" replace />} />
            <Route path="/focus" element={<FocusPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/flashcards" element={<FlashcardsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/social" element={<SocialPage />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
