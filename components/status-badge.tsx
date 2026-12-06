import { cn } from "cn";
import {
  CalendarCheck,
  CircleCheck,
  CircleX,
  Hourglass,
  Search,
  Handshake,
  TriangleExclamationPoint,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Status in plain words with an icon (WCAG 1.4.1: never colour alone).
 * Tone picks the colour; the text carries the meaning.
 */
export type StatusTone = "waiting" | "active" | "done" | "problem" | "off";

/** Tonal fills, no coloured edges (an edge appears only in the contrast theme). */
const TONE: Record<StatusTone, { icon: LucideIcon; className: string }> = {
  waiting: {
    icon: Search,
    className: "bg-(--color-container-accent) text-(--color-on-container-accent)",
  },
  active: {
    icon: Handshake,
    className: "bg-(--color-action-tonal) text-(--color-on-action-tonal)",
  },
  done: { icon: CircleCheck, className: "bg-(--color-success-container) text-foreground" },
  problem: {
    icon: TriangleExclamationPoint,
    className: "bg-(--color-danger-container) text-foreground",
  },
  off: { icon: CircleX, className: "bg-(--color-surface-container-high) text-foreground" },
};

export function StatusBadge({
  tone,
  children,
  icon,
  className,
}: {
  tone: StatusTone;
  children: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  const Icon = icon ?? TONE[tone].icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-(--radius-chip) border-2 border-(--color-control-border) px-3 py-0.5 text-sm font-bold",
        TONE[tone].className,
      )}
    >
      <Icon aria-hidden className={cn("icon", className)} />
      <span>{children}</span>
    </span>
  );
}

/** Icons for the announcement status line „Szukamy pomocnika” → … → „Zrobione”. */
export const STATUS_ICONS = { Search, Handshake, CalendarCheck, CircleCheck, Hourglass } as const;
