/**
 * Sidebar navigation — icon rail with labels.
 * Highlights the active route. Collapsible via settings.
 */

import { NavLink } from "react-router-dom";
import {
  Timer,
  MessageCircle,
  GraduationCap,
  CheckSquare,
  Layers,
  CalendarDays,
  BarChart3,
  Settings,
  Users,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";

interface NavItem {
  readonly path: string;
  readonly label: string;
  readonly icon: React.ComponentType<{ className?: string }>;
  readonly shortcut?: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { path: "/focus", label: "Focus", icon: Timer, shortcut: "F" },
  { path: "/chat", label: "Chat", icon: MessageCircle, shortcut: "C" },
  { path: "/courses", label: "Courses", icon: GraduationCap, shortcut: "L" },
  { path: "/tasks", label: "Tasks", icon: CheckSquare, shortcut: "T" },
  { path: "/flashcards", label: "Review", icon: Layers, shortcut: "R" },
  { path: "/calendar", label: "Calendar", icon: CalendarDays, shortcut: "K" },
  { path: "/analytics", label: "Analytics", icon: BarChart3, shortcut: "A" },
  { path: "/social", label: "Social", icon: Users, shortcut: "S" },
];

export function Sidebar() {
  const collapsed = useStore((s) => s.settings.sidebarCollapsed);

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--sidebar))]",
        "transition-all duration-200",
        collapsed ? "w-16" : "w-52"
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center gap-2 px-4 border-b border-[hsl(var(--border))]">
        <Sparkles className="h-6 w-6 text-[hsl(var(--primary))] shrink-0" />
        {!collapsed && (
          <span className="text-lg font-bold bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--accent))] bg-clip-text text-transparent">
            Stellar
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-2 space-y-1 px-2">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                "text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--secondary))]",
                isActive && "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--sidebar-active))]"
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
            {!collapsed && item.shortcut && (
              <kbd className="ml-auto text-[10px] text-[hsl(var(--muted-foreground))] bg-[hsl(var(--secondary))] px-1.5 py-0.5 rounded">
                {item.shortcut}
              </kbd>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Settings link */}
      <div className="border-t border-[hsl(var(--border))] p-2">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
              "text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--secondary))]",
              isActive && "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--sidebar-active))]"
            )
          }
        >
          <Settings className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Settings</span>}
        </NavLink>
      </div>
    </aside>
  );
}
