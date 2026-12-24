import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "outline" | "success";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors",
        variant === "default" &&
          "bg-[var(--bg-input)] text-[var(--text-primary)]",
        variant === "outline" &&
          "border border-[var(--border-color)] text-[var(--text-secondary)]",
        variant === "success" &&
          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        className
      )}
      {...props}
    />
  );
}
