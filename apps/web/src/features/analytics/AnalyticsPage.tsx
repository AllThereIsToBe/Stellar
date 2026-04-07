/**
 * Analytics Page — Focus time charts, course breakdown, goal progress.
 * Visual dashboard with bar charts, progress bars, and streaks.
 */

import { useState, useMemo } from "react";
import { BarChart3, TrendingUp, Target, Flame } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import {
  totalFocusMinutes,
  focusByCourse,
  dailyFocusTotals,
  goalProgress,
  type TimeWindow,
} from "@stellar/core";

const WINDOWS: { value: TimeWindow; label: string }[] = [
  { value: "day", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "year", label: "This Year" },
  { value: "all", label: "All Time" },
];

export default function AnalyticsPage() {
  const sessions = useStore((s) => s.focusSessions);
  const courses = useStore((s) => s.courses);
  const goals = useStore((s) => s.goals);

  const [window, setWindow] = useState<TimeWindow>("week");

  const total = totalFocusMinutes(sessions, window);
  const byCourse = focusByCourse(sessions, courses, window);
  const daily = useMemo(() => dailyFocusTotals(sessions, 30), [sessions]);
  const maxDaily = Math.max(...daily.map((d) => d.minutes), 1);

  /* Streak calculation */
  const streak = useMemo(() => {
    let count = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0]!;
      const dayHasFocus = daily.find((x) => x.date === dateStr)?.minutes ?? 0;
      if (dayHasFocus > 0) count++;
      else if (i > 0) break; // Don't break on today if it's still early
    }
    return count;
  }, [daily]);

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <div className="flex gap-1 rounded-lg border border-[hsl(var(--border))] overflow-hidden">
          {WINDOWS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setWindow(value)}
              className={cn(
                "px-3 py-1.5 text-xs font-medium transition-colors",
                value === window
                  ? "bg-[hsl(var(--primary))] text-white"
                  : "hover:bg-[hsl(var(--secondary))]"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[hsl(var(--primary)/0.15)] flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-[hsl(var(--primary))]" />
              </div>
              <div>
                <p className="text-2xl font-bold">{total}</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Minutes focused</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[hsl(var(--accent)/0.15)] flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-[hsl(var(--accent))]" />
              </div>
              <div>
                <p className="text-2xl font-bold">{Math.round(total / 60)}</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Hours total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[hsl(var(--warning)/0.15)] flex items-center justify-center">
                <Flame className="h-5 w-5 text-[hsl(var(--warning))]" />
              </div>
              <div>
                <p className="text-2xl font-bold">{streak}</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Day streak</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[hsl(var(--success)/0.15)] flex items-center justify-center">
                <Target className="h-5 w-5 text-[hsl(var(--success))]" />
              </div>
              <div>
                <p className="text-2xl font-bold">{sessions.length}</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Total sessions</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Daily Focus (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-1 h-40">
            {daily.map(({ date, minutes }) => (
              <div key={date} className="flex-1 flex flex-col items-center group relative">
                <div
                  className="w-full rounded-t bg-[hsl(var(--primary))] transition-all hover:opacity-80 min-h-[2px]"
                  style={{ height: `${(minutes / maxDaily) * 100}%` }}
                />
                {/* Tooltip on hover */}
                <div className="absolute bottom-full mb-2 hidden group-hover:block bg-[hsl(var(--popover))] text-[hsl(var(--popover-foreground))] text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap z-10">
                  {date}: {minutes} min
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        {/* By Course */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Focus by Course</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {byCourse.length === 0 ? (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">No data yet</p>
            ) : (
              byCourse.map(({ course, minutes }) => (
                <div key={course.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{course.code}</span>
                    <span className="text-[hsl(var(--muted-foreground))]">{minutes} min</span>
                  </div>
                  <div className="h-2 rounded-full bg-[hsl(var(--secondary))]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(minutes / Math.max(total, 1)) * 100}%`,
                        backgroundColor: course.color,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Goals */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Weekly Goals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {goals.length === 0 ? (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">No goals set. Add goals in Settings.</p>
            ) : (
              goals.map((goal) => {
                const prog = goalProgress(goal, sessions);
                return (
                  <div key={goal.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{goal.name}</span>
                      <span className="text-[hsl(var(--muted-foreground))]">{prog.current}/{prog.target} min</span>
                    </div>
                    <div className="h-2 rounded-full bg-[hsl(var(--secondary))]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          prog.percent >= 100 ? "bg-[hsl(var(--success))]" : "bg-[hsl(var(--primary))]"
                        )}
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
