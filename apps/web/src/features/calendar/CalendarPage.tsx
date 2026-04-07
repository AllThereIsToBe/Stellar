/**
 * Calendar Page — Visual week/month calendar with ICS import.
 * Shows events from imported calendars + task due dates.
 */

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { importCalendar } from "@/lib/api";

type ViewMode = "week" | "month";

/** Get all days in a month grid (includes padding from prev/next months) */
function getMonthGrid(year: number, month: number): Date[] {
  const firstDay = new Date(year, month, 1);
  const startPad = firstDay.getDay();
  const grid: Date[] = [];

  for (let i = -startPad; i < 42 - startPad; i++) {
    const d = new Date(year, month, 1 + i);
    grid.push(d);
  }

  return grid;
}

/** Get week dates starting from a given date */
function getWeekDates(date: Date): Date[] {
  const start = new Date(date);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d;
  });
}

function formatDateKey(d: Date): string {
  return d.toISOString().split("T")[0]!;
}

const HOURS = Array.from({ length: 16 }, (_, i) => i + 7); // 7am to 10pm

export default function CalendarPage() {
  const events = useStore((s) => s.calendarEvents);
  const tasks = useStore((s) => s.tasks);
  const addSource = useStore((s) => s.addCalendarSource);
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showImport, setShowImport] = useState(false);
  const [importName, setImportName] = useState("");
  const [importUrl, setImportUrl] = useState("");

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthGrid = useMemo(() => getMonthGrid(year, month), [year, month]);
  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate]);
  const today = formatDateKey(new Date());

  /* Map events to date keys */
  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof events>();
    for (const event of events) {
      const key = new Date(event.startAt).toISOString().split("T")[0]!;
      const existing = map.get(key) ?? [];
      map.set(key, [...existing, event]);
    }
    /* Also show task due dates */
    for (const task of tasks) {
      if (task.dueDate && task.status !== "done") {
        const existing = map.get(task.dueDate) ?? [];
        map.set(task.dueDate, [
          ...existing,
          {
            id: task.id as any,
            sourceId: "" as any,
            title: `📋 ${task.title}`,
            startAt: new Date(task.dueDate).getTime(),
            endAt: new Date(task.dueDate).getTime() + 3600000,
            tags: [],
          },
        ]);
      }
    }
    return map;
  }, [events, tasks]);

  const navigate = (delta: number) => {
    const d = new Date(currentDate);
    if (viewMode === "month") d.setMonth(d.getMonth() + delta);
    else d.setDate(d.getDate() + delta * 7);
    setCurrentDate(d);
  };

  const handleImport = async () => {
    if (!importName.trim() || !importUrl.trim()) return;
    try {
      await importCalendar(importName, importUrl);
      addSource({ name: importName, kind: "ics_url", origin: importUrl });
      setShowImport(false);
      setImportName("");
      setImportUrl("");
    } catch {
      /* Will add proper error handling with toast */
    }
  };

  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Calendar</h1>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" onClick={() => navigate(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium w-40 text-center">
              {viewMode === "month"
                ? currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
                : `Week of ${weekDates[0]!.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
            </span>
            <Button size="icon" variant="ghost" onClick={() => navigate(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setCurrentDate(new Date())}>Today</Button>
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-lg border border-[hsl(var(--border))] overflow-hidden">
            <button
              className={cn("px-3 py-1.5 text-xs font-medium", viewMode === "week" && "bg-[hsl(var(--primary))] text-white")}
              onClick={() => setViewMode("week")}
            >Week</button>
            <button
              className={cn("px-3 py-1.5 text-xs font-medium", viewMode === "month" && "bg-[hsl(var(--primary))] text-white")}
              onClick={() => setViewMode("month")}
            >Month</button>
          </div>
          <Button size="sm" variant="outline" onClick={() => setShowImport(true)}>
            <Download className="h-4 w-4" /> Import
          </Button>
        </div>
      </div>

      {/* Import Modal */}
      {showImport && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3">Import Calendar (ICS)</h3>
          <div className="flex gap-2">
            <Input placeholder="Calendar name" value={importName} onChange={(e) => setImportName(e.target.value)} />
            <Input placeholder="ICS URL (Canvas, Google, Outlook)" value={importUrl} onChange={(e) => setImportUrl(e.target.value)} className="flex-1" />
            <Button size="sm" onClick={handleImport}>Import</Button>
            <Button size="sm" variant="ghost" onClick={() => setShowImport(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      {/* Month View */}
      {viewMode === "month" && (
        <div className="flex-1 grid grid-cols-7 grid-rows-[auto_repeat(6,1fr)] gap-px bg-[hsl(var(--border))] rounded-lg overflow-hidden">
          {/* Day headers */}
          {DAYS.map((day) => (
            <div key={day} className="bg-[hsl(var(--card))] px-2 py-2 text-xs font-medium text-center text-[hsl(var(--muted-foreground))]">
              {day}
            </div>
          ))}

          {/* Day cells */}
          {monthGrid.map((date, i) => {
            const key = formatDateKey(date);
            const isToday = key === today;
            const isCurrentMonth = date.getMonth() === month;
            const dayEvents = eventsByDate.get(key) ?? [];

            return (
              <div
                key={i}
                className={cn(
                  "bg-[hsl(var(--card))] p-1.5 min-h-[80px]",
                  !isCurrentMonth && "opacity-40"
                )}
              >
                <span className={cn(
                  "text-xs font-medium inline-flex h-6 w-6 items-center justify-center rounded-full",
                  isToday && "bg-[hsl(var(--primary))] text-white"
                )}>
                  {date.getDate()}
                </span>
                <div className="mt-1 space-y-0.5">
                  {dayEvents.slice(0, 3).map((event, j) => (
                    <div key={j} className="text-[10px] leading-tight px-1 py-0.5 rounded bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] truncate">
                      {event.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <span className="text-[10px] text-[hsl(var(--muted-foreground))]">+{dayEvents.length - 3} more</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Week View */}
      {viewMode === "week" && (
        <div className="flex-1 grid grid-cols-[60px_repeat(7,1fr)] gap-px bg-[hsl(var(--border))] rounded-lg overflow-hidden overflow-y-auto">
          {/* Header row */}
          <div className="bg-[hsl(var(--card))]" />
          {weekDates.map((date) => {
            const key = formatDateKey(date);
            const isToday = key === today;
            return (
              <div key={key} className={cn("bg-[hsl(var(--card))] p-2 text-center", isToday && "bg-[hsl(var(--primary)/0.08)]")}>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">{DAYS[date.getDay()]}</p>
                <p className={cn("text-sm font-semibold", isToday && "text-[hsl(var(--primary))]")}>{date.getDate()}</p>
              </div>
            );
          })}

          {/* Hour rows */}
          {HOURS.map((hour) => (
            <>
              <div key={`h-${hour}`} className="bg-[hsl(var(--card))] px-2 py-1 text-right">
                <span className="text-[10px] text-[hsl(var(--muted-foreground))]">
                  {hour > 12 ? `${hour - 12}pm` : hour === 12 ? "12pm" : `${hour}am`}
                </span>
              </div>
              {weekDates.map((date) => {
                const key = formatDateKey(date);
                const dayEvents = (eventsByDate.get(key) ?? []).filter((e) => {
                  const h = new Date(e.startAt).getHours();
                  return h === hour;
                });
                return (
                  <div key={`${key}-${hour}`} className="bg-[hsl(var(--card))] p-0.5 min-h-[40px] border-t border-[hsl(var(--border)/0.3)]">
                    {dayEvents.map((e, j) => (
                      <div key={j} className="text-[10px] px-1 py-0.5 rounded bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] truncate">
                        {e.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </>
          ))}
        </div>
      )}
    </div>
  );
}
