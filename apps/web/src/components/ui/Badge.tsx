/**
 * Badge component for status labels, tags, and counts.
 */

import { type HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/cn";

type BadgeVariant = "default" | "secondary" | "success" | "warning" | "destructive" | "outline";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]",
  secondary: "bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))]",
  success: "bg-[hsl(var(--success))] text-white",
  warning: "bg-[hsl(var(--warning))] text-white",
  destructive: "bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-foreground))]",
  outline: "border border-[hsl(var(--border))] text-[hsl(var(--foreground))]",
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = "default", className, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  )
);

Badge.displayName = "Badge";
