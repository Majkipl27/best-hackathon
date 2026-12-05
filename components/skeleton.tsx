"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import { pl } from "@/lib/copy/pl";

export type SkeletonShape = "list" | "page" | "form" | "chat";

/**
 * Loading skeleton (UI refresh): grey blocks in the shape of the screen that is coming, so
 * nothing jumps when the data arrives. The space is reserved at once but the blocks appear only
 * after 300 ms, so fast loads don't flicker. One polite status text for screen readers;
 * `aria-busy` on the container. The pulse is `motion-safe` only and never in Prosty (tokens.css
 * stops all animation there). Contrast theme: black outlines instead of grey fills.
 */
export function Skeleton({
  shape = "list",
  className,
}: {
  shape?: SkeletonShape;
  className?: string;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), 300);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn("flex min-w-0 flex-col gap-(--gap)", !shown && "invisible", className)}
    >
      <span className="sr-only">{pl.states.loading}</span>
      <div aria-hidden className="flex min-w-0 flex-col gap-(--gap) motion-safe:animate-pulse">
        {shape === "page" ? (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between">
              <Bar className="w-16" />
              <Bar className="w-32" />
            </div>
            <Bar className="h-[var(--title-size)] w-2/3" />
          </div>
        ) : null}
        {shape === "form" ? (
          <div className="flex flex-col gap-5 rounded-(--radius) bg-card p-4 [border:var(--group-border)]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <Bar className="w-1/3" />
                <Bar className="h-(--tap) w-full rounded-(--radius)" />
              </div>
            ))}
          </div>
        ) : shape === "chat" ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Bar
                key={i}
                className={cn("h-16 w-3/4 rounded-(--radius)", i % 2 ? "self-start" : "self-end")}
              />
            ))}
          </div>
        ) : (
          <div className="flex min-w-0 flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card [border:var(--group-border)]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-start gap-3 px-(--row-pad-x) py-(--row-pad-y)">
                <Bar className="size-[2.25rem] shrink-0 rounded-[calc(var(--radius)*0.65)]" />
                <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
                  <Bar className={i === 1 ? "w-1/2" : "w-3/4"} />
                  <Bar className="w-1/3" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Bar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "block h-[1em] rounded-md bg-muted contrast:border-2 contrast:border-foreground contrast:bg-card",
        className,
      )}
    />
  );
}
