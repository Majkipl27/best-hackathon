"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import { CircleExclamationPoint, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pl } from "@/lib/copy/pl";

/** Every screen has loading, empty and error states (§20). None auto-dismiss (WCAG 2.2.1). */

export type SkeletonShape = "rows" | "detail" | "form" | "inline";

function Bar({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton block h-[1em]", className)} />;
}

/** Placeholder blocks in the shape of the screen that is coming, so nothing jumps. */
function Skeleton({ shape, rows }: { shape: SkeletonShape; rows: number }) {
  if (shape === "detail") {
    return (
      <div className="flex flex-col gap-4 py-2">
        <Bar className="h-[1.6em] w-3/4" />
        <Bar className="w-28" />
        <div className="flex flex-col gap-2">
          <Bar className="w-full" />
          <Bar className="w-11/12" />
          <Bar className="w-2/3" />
        </div>
        <Bar className="h-(--tap) w-48" />
        <div className="flex flex-col gap-2 border-t-(length:--line) border-border pt-4">
          <Bar className="w-1/2" />
          <Bar className="w-5/6" />
        </div>
      </div>
    );
  }
  if (shape === "form") {
    return (
      <div className="flex flex-col gap-5 py-2">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Bar className="w-32" />
            <Bar className="h-(--tap) w-full" />
          </div>
        ))}
        <Bar className="h-(--tap) w-40" />
      </div>
    );
  }
  return (
    <ul className="flex flex-col border-t-(length:--line) border-border">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex flex-col gap-2 border-b-(length:--line) border-border py-5">
          <Bar className="w-24" />
          <Bar className="h-[1.4em] w-3/4" />
          <Bar className="w-full" />
          <Bar className="w-1/2" />
        </li>
      ))}
    </ul>
  );
}

/**
 * Loading. `shape` matches the screen that is coming (list rows, a detail page, a form); it
 * appears only after `delayMs` so fast loads don't flicker. The container is `aria-busy` and
 * says `label` once, politely, to screen readers. `inline` = a visible line with an icon, for
 * waits the person started themselves (the AI is thinking). No animation in Prosty or with
 * reduced motion (static blocks, static icon).
 */
export function LoadingState({
  label = pl.states.loading,
  shape = "rows",
  rows = 3,
  delayMs = 300,
  className,
}: {
  label?: string;
  shape?: SkeletonShape;
  rows?: number;
  delayMs?: number;
  className?: string;
}) {
  const [show, setShow] = useState(shape === "inline" || delayMs <= 0);
  useEffect(() => {
    if (show) return;
    const t = window.setTimeout(() => setShow(true), delayMs);
    return () => window.clearTimeout(t);
  }, [show, delayMs]);

  if (shape === "inline") {
    return (
      <div
        role="status"
        aria-busy="true"
        className={cn("flex min-w-0 items-center gap-3 py-6 text-muted-foreground", className)}
      >
        <LoaderCircle aria-hidden className="icon motion-safe:animate-spin" />
        <span>{label}</span>
      </div>
    );
  }
  return (
    <div role="status" aria-busy="true" className={cn("min-w-0", className)}>
      <span className="sr-only">{label}</span>
      {show ? <Skeleton shape={shape} rows={rows} /> : null}
    </div>
  );
}

export function EmptyState({
  title = pl.states.emptyTitle,
  children,
  action,
  className,
}: {
  title?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col items-start gap-3 py-2", className)}>
      <Inbox aria-hidden className="icon text-muted-foreground" />
      <p className="text-lg font-bold">{title}</p>
      {children ? <div className="text-muted-foreground">{children}</div> : null}
      {action}
    </div>
  );
}

export function ErrorState({
  title = pl.states.errorTitle,
  children = pl.states.errorBody,
  onRetry,
  className,
}: {
  title?: string;
  children?: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex min-w-0 flex-col items-start gap-3 border-[5px] border-(--danger) bg-background p-5",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-lg font-bold">
        <CircleExclamationPoint aria-hidden className="icon text-(--danger)" />
        {title}
      </p>
      <div>{children}</div>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {pl.common.retry}
        </Button>
      ) : null}
    </div>
  );
}

/** Polite live region for „Wysłano”, new messages etc. (WCAG 4.1.3). */
export function StatusMessage({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <p aria-live="polite" role="status" className={cn("font-bold", className)}>
      {children}
    </p>
  );
}
