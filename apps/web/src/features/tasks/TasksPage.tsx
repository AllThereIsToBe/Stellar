/**
 * Tasks Page — Kanban board with drag-and-drop feel.
 * Columns: Todo, In Progress, Done.
 * Tasks have priority, due date, course link, tags, energy level.
 */

import { useState } from "react";
import { Plus, Calendar, Flag, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { useStore } from "@/lib/store";
import { tasksByStatus, taskUrgencyScore } from "@stellar/core";
import type { TaskStatus, TaskPriority, EnergyLevel, CourseId } from "@stellar/core";

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
  archived: "Archived",
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  urgent: "destructive",
  high: "warning",
  medium: "default",
  low: "secondary",
} as const;

export default function TasksPage() {
  const tasks = useStore((s) => s.tasks);
  const courses = useStore((s) => s.courses);
  const addTask = useStore((s) => s.addTask);
  const setTaskStatus = useStore((s) => s.setTaskStatus);
  const removeTask = useStore((s) => s.removeTask);

  const [showNewTask, setShowNewTask] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<TaskPriority>("medium");
  const [newDueDate, setNewDueDate] = useState("");
  const [newCourseId, setNewCourseId] = useState<CourseId | "">("");
  const [newEnergy, setNewEnergy] = useState<EnergyLevel>("medium");

  const grouped = tasksByStatus(tasks);

  const handleAddTask = () => {
    if (!newTitle.trim()) return;
    addTask({
      title: newTitle.trim(),
      description: "",
      status: "todo",
      priority: newPriority,
      energyLevel: newEnergy,
      dueDate: newDueDate || undefined,
      courseId: newCourseId || undefined,
      tagIds: [],
    });
    setNewTitle("");
    setNewPriority("medium");
    setNewDueDate("");
    setNewCourseId("");
    setShowNewTask(false);
  };

  const columns: { status: TaskStatus; color: string }[] = [
    { status: "todo", color: "hsl(var(--muted-foreground))" },
    { status: "in_progress", color: "hsl(var(--primary))" },
    { status: "done", color: "hsl(var(--success))" },
  ];

  return (
    <div className="flex flex-col h-full p-6 gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tasks</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            {tasks.filter((t) => t.status !== "done" && t.status !== "archived").length} active tasks
          </p>
        </div>
        <Button onClick={() => setShowNewTask(true)}>
          <Plus className="h-4 w-4" /> Add Task
        </Button>
      </div>

      {/* New Task Form */}
      {showNewTask && (
        <Card className="p-4">
          <div className="flex flex-col gap-3">
            <Input
              placeholder="Task title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
              autoFocus
            />
            <div className="flex gap-3 flex-wrap">
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="h-9 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <select
                value={newEnergy}
                onChange={(e) => setNewEnergy(e.target.value as EnergyLevel)}
                className="h-9 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-2 text-sm"
              >
                <option value="low">Low Energy</option>
                <option value="medium">Med Energy</option>
                <option value="high">High Energy</option>
              </select>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="h-9 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-2 text-sm"
              />
              <select
                value={newCourseId}
                onChange={(e) => setNewCourseId(e.target.value as CourseId)}
                className="h-9 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-2 text-sm"
              >
                <option value="">No course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAddTask}>Add</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowNewTask(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Kanban Board */}
      <div className="flex-1 grid grid-cols-3 gap-4 min-h-0">
        {columns.map(({ status, color }) => {
          const columnTasks = (grouped[status as keyof typeof grouped] ?? [])
            .slice()
            .sort((a, b) => taskUrgencyScore(b) - taskUrgencyScore(a));

          return (
            <div key={status} className="flex flex-col min-h-0">
              <div className="flex items-center gap-2 mb-3 px-1">
                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                <h2 className="text-sm font-semibold">{STATUS_LABELS[status]}</h2>
                <Badge variant="secondary" className="ml-auto">{columnTasks.length}</Badge>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {columnTasks.map((task) => {
                  const course = courses.find((c) => c.id === task.courseId);
                  return (
                    <Card key={task.id} className="p-3 hover:border-[hsl(var(--primary)/0.5)] transition-colors group">
                      <div className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium leading-tight">{task.title}</p>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <Badge variant={PRIORITY_COLORS[task.priority] as "default"}>
                              <Flag className="h-3 w-3 mr-1" />
                              {task.priority}
                            </Badge>
                            {task.dueDate && (
                              <Badge variant="outline">
                                <Calendar className="h-3 w-3 mr-1" />
                                {task.dueDate}
                              </Badge>
                            )}
                            {course && (
                              <Badge variant="secondary" style={{ color: course.color }}>
                                {course.code}
                              </Badge>
                            )}
                            <Badge variant="outline">
                              <Zap className="h-3 w-3 mr-1" />
                              {task.energyLevel}
                            </Badge>
                          </div>
                        </div>

                        {/* Quick actions */}
                        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {status !== "done" && (
                            <button
                              onClick={() => setTaskStatus(
                                task.id,
                                status === "todo" ? "in_progress" : "done"
                              )}
                              className="text-xs text-[hsl(var(--primary))] hover:underline"
                            >
                              {status === "todo" ? "Start" : "Done"}
                            </button>
                          )}
                          {status === "done" && (
                            <button
                              onClick={() => removeTask(task.id)}
                              className="text-xs text-[hsl(var(--destructive))] hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
