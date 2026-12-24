import * as React from "react";
import { cn } from "@/lib/utils";

interface RuvoLogoProps {
  className?: string;
  size?: number;
}

/**
 * Geometric spiral / flower emblem representing Ruvo.
 * Adapts automatically to currentColor (black in light mode, crisp white in dark mode).
 */
export function RuvoLogo({ className, size = 28 }: RuvoLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Ruvo Logo"
      className={cn("shrink-0 text-current", className)}
    >
      <g transform="translate(18, 18)">
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(0)"
        />
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(45)"
        />
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(90)"
        />
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(135)"
        />
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(180)"
        />
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(225)"
        />
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(270)"
        />
        <path
          d="M0 -13.5 C2.8 -13.5 4.4 -9.5 3.6 -5.2 C2.9 -1.5 1.2 -0.2 0 -0.2 C-1.2 -0.2 -2.9 -1.5 -3.6 -5.2 C-4.4 -9.5 -2.8 -13.5 0 -13.5 Z"
          fill="currentColor"
          transform="rotate(315)"
        />
        <circle cx="0" cy="0" r="3.2" fill="var(--bg-main, #FFFFFF)" />
      </g>
    </svg>
  );
}

export function RuvoWordmark({
  size = 26,
  className,
  textClassName,
}: {
  size?: number;
  className?: string;
  textClassName?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <RuvoLogo size={size} />
      <span
        className={cn(
          "font-serif font-bold tracking-tight leading-none",
          textClassName
        )}
      >
        Ruvo
      </span>
    </div>
  );
}
