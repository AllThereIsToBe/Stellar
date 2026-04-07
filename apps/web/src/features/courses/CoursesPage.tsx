/**
 * Courses Page — Manage courses, materials, lessons, and notes.
 * Each course has its own color, materials library, and AI tutor chat.
 */

import { useState } from "react";
import { Plus, BookOpen, FileText, Upload, MessageCircle, Folder } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { focusByCourse } from "@stellar/core";
import type { CourseId } from "@stellar/core";

const COURSE_COLORS = [
  "#6366f1", "#f43f5e", "#14b8a6", "#f59e0b", "#8b5cf6",
  "#ec4899", "#06b6d4", "#84cc16", "#ef4444", "#3b82f6",
];

export default function CoursesPage() {
  const courses = useStore((s) => s.courses);
  const sessions = useStore((s) => s.focusSessions);
  const addCourse = useStore((s) => s.addCourse);

  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newSemester, setNewSemester] = useState("Spring 2026");
  const [selectedCourse, setSelectedCourse] = useState<CourseId | null>(null);

  const handleAddCourse = () => {
    if (!newName.trim() || !newCode.trim()) return;
    const color = COURSE_COLORS[courses.length % COURSE_COLORS.length]!;
    addCourse({
      name: newName.trim(),
      code: newCode.trim().toUpperCase(),
      color,
      icon: "book",
      semester: newSemester,
    });
    setNewName("");
    setNewCode("");
    setShowNew(false);
  };

  const courseMinutes = focusByCourse(sessions, courses, "week");
  const activeCourse = courses.find((c) => c.id === selectedCourse);

  return (
    <div className="flex h-full">
      {/* Course List */}
      <div className="w-72 border-r border-[hsl(var(--border))] flex flex-col">
        <div className="p-4 border-b border-[hsl(var(--border))] flex items-center justify-between">
          <h1 className="text-lg font-bold">Courses</h1>
          <Button size="icon" variant="ghost" onClick={() => setShowNew(true)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {showNew && (
          <div className="p-3 border-b border-[hsl(var(--border))] space-y-2">
            <Input placeholder="Course code (e.g. MATH201)" value={newCode} onChange={(e) => setNewCode(e.target.value)} autoFocus />
            <Input placeholder="Course name" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <Input placeholder="Semester" value={newSemester} onChange={(e) => setNewSemester(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAddCourse}>Add</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowNew(false)}>Cancel</Button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {courses.length === 0 ? (
            <p className="text-xs text-[hsl(var(--muted-foreground))] p-3">
              No courses yet. Add your first course to get started.
            </p>
          ) : (
            courses.map((course) => {
              const mins = courseMinutes.find((c) => c.course.id === course.id)?.minutes ?? 0;
              return (
                <button
                  key={course.id}
                  onClick={() => setSelectedCourse(course.id)}
                  className={cn(
                    "w-full text-left px-3 py-3 rounded-lg transition-colors",
                    course.id === selectedCourse
                      ? "bg-[hsl(var(--secondary))]"
                      : "hover:bg-[hsl(var(--secondary)/0.5)]"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: course.color }} />
                    <span className="text-sm font-semibold truncate">{course.code}</span>
                  </div>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5 truncate">{course.name}</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">{mins} min this week</p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Course Detail */}
      <div className="flex-1 p-6 overflow-y-auto">
        {!activeCourse ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-[hsl(var(--muted-foreground))]" />
              <h2 className="text-lg font-semibold mb-1">Select a course</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                Choose a course from the sidebar to view its materials and notes.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Course Header */}
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: activeCourse.color + "22" }}>
                <BookOpen className="h-5 w-5" style={{ color: activeCourse.color }} />
              </div>
              <div>
                <h2 className="text-xl font-bold">{activeCourse.code} — {activeCourse.name}</h2>
                <p className="text-sm text-[hsl(var(--muted-foreground))]">{activeCourse.semester}</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { icon: FileText, label: "Notes", count: activeCourse.notes.length },
                { icon: Folder, label: "Materials", count: 0 },
                { icon: BookOpen, label: "Lessons", count: activeCourse.lessons.length },
                { icon: MessageCircle, label: "AI Tutor", count: activeCourse.chatThreads.length },
              ].map(({ icon: Icon, label, count }) => (
                <Card key={label} className="p-4 cursor-pointer hover:border-[hsl(var(--primary)/0.5)] transition-colors">
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">{count} items</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Upload Area */}
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-8">
                <Upload className="h-8 w-8 text-[hsl(var(--muted-foreground))] mb-3" />
                <p className="text-sm font-medium mb-1">Upload Materials</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Drop PDFs, slides, or images here. They'll be indexed for AI-powered search.
                </p>
              </CardContent>
            </Card>

            {/* Notes Preview */}
            {activeCourse.notes.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold mb-3">Recent Notes</h3>
                <div className="space-y-2">
                  {activeCourse.notes.slice(-5).reverse().map((note) => (
                    <Card key={note.id} className="p-3">
                      <p className="text-sm font-medium">{note.title}</p>
                      <p className="text-xs text-[hsl(var(--muted-foreground))] line-clamp-2 mt-1">
                        {note.content}
                      </p>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
