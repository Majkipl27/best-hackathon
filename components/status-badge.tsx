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
  // Gazeta: no tinted pills; a coloured rule on the left, the words in ink.
  waiting: { icon: Search, className: "border-(--warm)" },
  active: { icon: Handshake, className: "border-primary" },
  done: { icon: CircleCheck, className: "border-(--success)" },
  problem: { icon: TriangleExclamationPoint, className: "border-(--danger)" },
  off: { icon: CircleX, className: "border-input" },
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
        "inline-flex items-center gap-1.5 border-l-[3px] py-0.5 pr-1 pl-2 text-sm font-bold text-foreground",
        TONE[tone].className,
      )}
    >
      <Icon aria-hidden className={cn("size-[1.2em] shrink-0", className)} />
      <span>{children}</span>
    </span>
  );
}

/** Icons for the announcement status line „Szukamy pomocnika” → … → „Zrobione”. */
export const STATUS_ICONS = { Search, Handshake, CalendarCheck, CircleCheck, Hourglass } as const;
