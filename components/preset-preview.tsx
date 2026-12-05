import { cn } from "cn";
import { CalendarDays, House, Megaphone, MessageCircle, UserRound } from "lucide-react";
import { pl } from "@/lib/copy/pl";
import type { Preset } from "@/lib/types";

/**
 * Miniature of the home screen in a preset, for the side-by-side offer in
 * onboarding (§12.4). Sizes are in em relative to the box, so the two
 * previews compare fairly at any font size. Decorative content: the box has
 * one accessible name and its inside is hidden from screen readers.
 */
export function PresetPreview({ preset, className }: { preset: Preset; className?: string }) {
  const prosty = preset === "prosty";
  const o = pl.onboarding;
  return (
    <div
      role="img"
      aria-label={o.previewLabel(pl.display.presets[preset].name)}
      className={cn(
        "flex aspect-[9/14] w-full flex-col overflow-hidden rounded-(--radius) border-2 border-input bg-background text-foreground",
        className,
      )}
      style={{ fontSize: prosty ? "0.8rem" : "0.6rem" }}
    >
      <div aria-hidden className="flex flex-1 flex-col gap-[0.6em] p-[0.8em]">
        <p className="text-[1.4em] font-bold">{o.previewGreeting}</p>
        {prosty
          ? o.previewTiles.map((t, i) => (
              <div
                key={t}
                className={cn(
                  "flex min-h-[3.2em] items-center rounded-[0.6em] px-[0.8em] text-[1.15em] font-bold",
                  i === 0 && "bg-primary text-primary-foreground",
                  i === 1 && "bg-(--color-action-tonal) text-(--color-on-action-tonal)",
                  i === 2 && "border-2 border-input",
                )}
              >
                {t}
              </div>
            ))
          : o.previewList.map((t) => (
              <div
                key={t}
                className="flex flex-col gap-[0.3em] rounded-[0.5em] border border-border bg-card p-[0.6em]"
              >
                <span className="font-bold">{t}</span>
                <span className="h-[0.5em] w-4/5 rounded bg-muted" />
                <span className="h-[0.5em] w-3/5 rounded bg-muted" />
              </div>
            ))}
      </div>
      {prosty ? null : (
        <div
          aria-hidden
          className="flex justify-around border-t border-(--color-outline-variant) bg-card py-[0.5em]"
        >
          {[House, Megaphone, CalendarDays, MessageCircle, UserRound].map((Icon, i) => (
            <Icon key={i} className="size-[1.3em]" />
          ))}
        </div>
      )}
    </div>
  );
}
