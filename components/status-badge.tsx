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

/* Lista: status is quiet text with an icon, coloured only by meaning, no pill fill. */
const TONE: Record<StatusTone, { icon: LucideIcon; className: string }> = {
  waiting: { icon: Search, className: "text-muted-foreground" },
  active: { icon: Handshake, className: "text-primary" },
  done: { icon: CircleCheck, className: "text-(--success)" },
  problem: { icon: TriangleExclamationPoint, className: "text-(--danger)" },
  off: { icon: CircleX, className: "text-muted-foreground" },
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
        "inline-flex items-center gap-1.5 text-sm font-bold contrast:text-foreground",
        TONE[tone].className,
      )}
    >
      <Icon aria-hidden className={cn("size-[1.15em] shrink-0", className)} />
      <span>{children}</span>
    </span>
  );
}

/** Icons for the announcement status line „Szukamy pomocnika” → … → „Zrobione”. */
export const STATUS_ICONS = { Search, Handshake, CalendarCheck, CircleCheck, Hourglass } as const;
