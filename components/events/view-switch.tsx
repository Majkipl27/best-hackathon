import Link from "next/link";
import { cn } from "cn";
import { CalendarDays, List } from "lucide-react";
import { pl } from "@/lib/copy/pl";

const t = pl.events;

/** „Lista” / „Kalendarz”: two links, the current one marked with aria-current and a border. */
export function EventsViewSwitch({ current }: { current: "list" | "calendar" }) {
  const items = [
    { id: "list", href: "/wydarzenia", label: t.viewList, icon: List },
    { id: "calendar", href: "/wydarzenia/kalendarz", label: t.viewCalendar, icon: CalendarDays },
  ] as const;
  return (
    <nav aria-label={t.viewLabel}>
      {/* Segmented control (Lista): grey track, white thumb on the current view. */}
      <ul className="flex flex-wrap gap-[3px] rounded-[calc(var(--radius-control)+3px)] bg-muted p-[3px] contrast:[border:2px_solid_#000]">
        {items.map(({ id, href, label, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id} className="flex-[1_1_7em]">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-(--tap) items-center justify-center gap-2 rounded-(--radius-control) px-4 py-1.5 font-bold",
                  active
                    ? "bg-card [box-shadow:0_0_0_1px_var(--border-card)] contrast:bg-foreground contrast:text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden className="icon" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
