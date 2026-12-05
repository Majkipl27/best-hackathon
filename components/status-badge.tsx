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

const TONE: Record<StatusTone, { icon: LucideIcon; className: string }> = {
  waiting: { icon: Search, className: "bg-(--warm-soft) text-foreground border-(--warm)" },
  active: { icon: Handshake, className: "bg-(--primary-soft) text-foreground border-primary" },
  done: { icon: CircleCheck, className: "bg-(--success-soft) text-foreground border-(--success)" },
  problem: {
    icon: TriangleExclamationPoint,
    className: "bg-(--danger-soft) text-foreground border-(--danger)",
  },
  off: { icon: CircleX, className: "bg-muted text-foreground border-input" },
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
        "inline-flex items-center gap-2 rounded-full border-2 px-3 py-1 text-sm font-bold",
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
