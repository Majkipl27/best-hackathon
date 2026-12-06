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
      <ul className="flex flex-wrap gap-2">
        {items.map(({ id, href, label, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id} className="flex-[1_1_8em]">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-(--tap) items-center justify-center gap-2 rounded-(--radius-button) border-2 px-4 py-2 font-bold",
                  active
                    ? "[border-width:3px] border-(--color-on-action-tonal) bg-(--color-action-tonal) text-(--color-on-action-tonal)"
                    : "border-input bg-card hover:bg-muted",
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
