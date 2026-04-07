/**
 * Focus Page — Pomodoro, Deep Work, and Sprint timer modes.
 * Large countdown display, session logging, course/tag attachment.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { Play, Pause, RotateCcw, Coffee } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import type { FocusMode, CourseId, TagId } from "@stellar/core";
import { totalFocusMinutes, suggestNextFocus } from "@stellar/core";

type TimerStatus = "idle" | "running" | "paused" | "break";

interface TimerState {
  status: TimerStatus;
  mode: FocusMode;
  secondsRemaining: number;
  totalSeconds: number;
  currentRound: number;
  startedAt: number | null;
}

/** Format seconds as MM:SS */
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function FocusPage() {
  const settings = useStore((s) => s.settings);
  const courses = useStore((s) => s.courses);
  const tags = useStore((s) => s.tags);
  const sessions = useStore((s) => s.focusSessions);
  const logSession = useStore((s) => s.logFocusSession);
  const state = useStore.getState();

  const [selectedMode, setSelectedMode] = useState<FocusMode>("pomodoro");
  const [selectedCourse, setSelectedCourse] = useState<CourseId | "">("");
  const [selectedTags, setSelectedTags] = useState<TagId[]>([]);
  const [note] = useState("");

  const presets = {
    pomodoro: settings.pomodoroPreset,
    deep: settings.deepWorkPreset,
    sprint: settings.sprintPreset,
  };

  const preset = presets[selectedMode];

  const [timer, setTimer] = useState<TimerState>({
    status: "idle",
    mode: selectedMode,
    secondsRemaining: preset.workMinutes * 60,
    totalSeconds: preset.workMinutes * 60,
    currentRound: 1,
    startedAt: null,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* Tick the timer every second */
  useEffect(() => {
    if (timer.status === "running" || timer.status === "break") {
      intervalRef.current = setInterval(() => {
        setTimer((prev) => {
          if (prev.secondsRemaining <= 1) {
            /* Timer finished */
            if (prev.status === "running") {
              /* Log the completed work session */
              logSession({
                mode: prev.mode,
                durationMinutes: preset.workMinutes,
                startedAt: prev.startedAt ?? Date.now(),
                endedAt: Date.now(),
                courseId: selectedCourse || undefined,
                taskId: undefined,
                tagIds: selectedTags,
                note,
              });

              /* Check if we should start a break or finish */
              if (prev.currentRound < preset.rounds) {
                return {
                  ...prev,
                  status: "break",
                  secondsRemaining: preset.breakMinutes * 60,
                  totalSeconds: preset.breakMinutes * 60,
                };
              }

              return { ...prev, status: "idle", secondsRemaining: 0 };
            }

            /* Break finished — start next round */
            return {
              ...prev,
              status: "running",
              secondsRemaining: preset.workMinutes * 60,
              totalSeconds: preset.workMinutes * 60,
              currentRound: prev.currentRound + 1,
              startedAt: Date.now(),
            };
          }

          return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
        });
      }, 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timer.status, preset, selectedCourse, selectedTags, note, logSession]);

  /* Update timer when mode changes (only if idle) */
  useEffect(() => {
    if (timer.status === "idle") {
      setTimer((prev) => ({
        ...prev,
        mode: selectedMode,
        secondsRemaining: presets[selectedMode].workMinutes * 60,
        totalSeconds: presets[selectedMode].workMinutes * 60,
        currentRound: 1,
      }));
    }
  }, [selectedMode]);

  const handleStart = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      status: "running",
      startedAt: prev.startedAt ?? Date.now(),
    }));
  }, []);

  const handlePause = useCallback(() => {
    setTimer((prev) => ({ ...prev, status: "paused" }));
  }, []);

  const handleReset = useCallback(() => {
    setTimer({
      status: "idle",
      mode: selectedMode,
      secondsRemaining: preset.workMinutes * 60,
      totalSeconds: preset.workMinutes * 60,
      currentRound: 1,
      startedAt: null,
    });
  }, [selectedMode, preset]);

  const progress = timer.totalSeconds > 0
    ? ((timer.totalSeconds - timer.secondsRemaining) / timer.totalSeconds) * 100
    : 0;

  const todayMinutes = totalFocusMinutes(sessions, "day");
  const weekMinutes = totalFocusMinutes(sessions, "week");
  const suggestions = suggestNextFocus(state);

  return (
    <div className="flex flex-col h-full p-6 gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Focus</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            {todayMinutes} min today &middot; {weekMinutes} min this week
          </p>
        </div>
      </div>

      <div className="flex flex-1 gap-6">
        {/* Timer Section */}
        <div className="flex-1 flex flex-col items-center justify-center gap-8">
          {/* Mode Selector */}
          <div className="flex gap-2">
            {(["pomodoro", "deep", "sprint"] as const).map((mode) => (
              <Button
                key={mode}
                variant={selectedMode === mode ? "primary" : "outline"}
                size="sm"
                onClick={() => setSelectedMode(mode)}
                disabled={timer.status !== "idle"}
              >
                {mode === "pomodoro" ? "Pomodoro" : mode === "deep" ? "Deep Work" : "Sprint"}
              </Button>
            ))}
          </div>

          {/* Timer Display */}
          <div className="relative flex items-center justify-center">
            {/* Progress ring */}
            <svg className="absolute w-64 h-64" viewBox="0 0 200 200">
              <circle
                cx="100" cy="100" r="90"
                fill="none"
                stroke="hsl(var(--secondary))"
                strokeWidth="4"
              />
              <circle
                cx="100" cy="100" r="90"
                fill="none"
                stroke={timer.status === "break" ? "hsl(var(--success))" : "hsl(var(--primary))"}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 90}
                strokeDashoffset={2 * Math.PI * 90 * (1 - progress / 100)}
                transform="rotate(-90 100 100)"
                className="transition-all duration-1000"
              />
            </svg>

            <div className="flex flex-col items-center z-10">
              <span className="text-6xl font-bold tabular-nums tracking-tight">
                {formatTime(timer.secondsRemaining)}
              </span>
              <span className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
                {timer.status === "break" ? (
                  <span className="flex items-center gap-1"><Coffee className="h-3 w-3" /> Break</span>
                ) : timer.status === "idle" ? (
                  "Ready"
                ) : timer.status === "paused" ? (
                  "Paused"
                ) : (
                  `Round ${timer.currentRound}/${preset.rounds}`
                )}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-3">
            {timer.status === "idle" || timer.status === "paused" ? (
              <Button size="lg" onClick={handleStart}>
                <Play className="h-5 w-5" /> {timer.status === "paused" ? "Resume" : "Start"}
              </Button>
            ) : (
              <Button size="lg" variant="secondary" onClick={handlePause}>
                <Pause className="h-5 w-5" /> Pause
              </Button>
            )}
            {timer.status !== "idle" && (
              <Button size="lg" variant="ghost" onClick={handleReset}>
                <RotateCcw className="h-5 w-5" /> Reset
              </Button>
            )}
          </div>

          {/* Session Config */}
          {timer.status === "idle" && (
            <div className="flex flex-col gap-3 w-full max-w-xs">
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value as CourseId)}
                className="h-10 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-3 text-sm"
              >
                <option value="">No course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                ))}
              </select>

              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() =>
                      setSelectedTags((prev) =>
                        prev.includes(tag.id)
                          ? prev.filter((id) => id !== tag.id)
                          : [...prev, tag.id]
                      )
                    }
                    className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium transition-all",
                      selectedTags.includes(tag.id)
                        ? "ring-2 ring-offset-1 ring-[hsl(var(--ring))]"
                        : "opacity-60 hover:opacity-100"
                    )}
                    style={{ backgroundColor: tag.color + "22", color: tag.color }}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar — Suggestions & Recent */}
        <div className="w-72 flex flex-col gap-4">
          {suggestions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Suggested Next</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {suggestions.slice(0, 3).map((s, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (s.courseId) setSelectedCourse(s.courseId);
                    }}
                    className="w-full text-left p-2 rounded-lg hover:bg-[hsl(var(--secondary))] transition-colors"
                  >
                    <p className="text-sm font-medium">{s.label}</p>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">{s.reason}</p>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Recent Sessions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {sessions.length === 0 ? (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">No sessions yet. Start focusing!</p>
              ) : (
                sessions.slice(-5).reverse().map((s) => (
                  <div key={s.id} className="flex justify-between text-sm">
                    <span className="capitalize">{s.mode}</span>
                    <span className="text-[hsl(var(--muted-foreground))]">{s.durationMinutes} min</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
