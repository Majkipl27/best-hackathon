"use client";

import { cn } from "cn";
import { useEffect, useState } from "react";
import { CircleExclamationPoint, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pl } from "@/lib/copy/pl";

/** Every screen has loading, empty and error states (§20). None auto-dismiss (WCAG 2.2.1). */

type SkeletonVariant = "list" | "detail" | "form" | "inline" | "message";

/** One grey bar. Static in Prosty and with reduced motion; edged in the contrast theme. */
function Bar({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "block h-[1em] rounded-[0.5em] bg-(--color-surface-container-highest) contrast:border-2 contrast:border-black",
        "in-data-[preset=prosty]:animate-none motion-safe:animate-pulse",
        className,
      )}
    />
  );
}

function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <span className="flex flex-col gap-3 rounded-(--radius-card) border-2 border-border bg-card p-4 sm:p-5">
      <Bar className="h-[1.25em] w-3/5" />
      {Array.from({ length: lines }, (_, i) => (
        <Bar key={i} className={i % 2 ? "w-2/5" : "w-4/5"} />
      ))}
    </span>
  );
}

function Skeleton({ variant, rows }: { variant: SkeletonVariant; rows: number }) {
  if (variant === "inline") return <Bar className="w-1/2" />;
  if (variant === "detail") {
    return (
      <>
        <Bar className="h-[1.75em] w-3/4" />
        {Array.from({ length: 3 }, (_, i) => (
          <span key={i} className="flex items-start gap-3">
            <Bar className="size-[1.5em] shrink-0 rounded-full" />
            <span className="flex flex-1 flex-col gap-2">
              <Bar className="w-1/4" />
              <Bar className="w-3/5" />
            </span>
          </span>
        ))}
        <SkeletonCard lines={3} />
      </>
    );
  }
  if (variant === "form") {
    return (
      <>
        {Array.from({ length: rows }, (_, i) => (
          <span key={i} className="flex flex-col gap-2">
            <Bar className="w-1/3" />
            <Bar className="h-(--tap) w-full rounded-(--radius-sm)" />
          </span>
        ))}
        <Bar className="h-(--tap) w-1/2 rounded-(--radius-button)" />
      </>
    );
  }
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </>
  );
}

/**
 * Loading = a skeleton shaped like the screen that's coming (list rows, a detail page or a
 * form), so nothing jumps when the data lands. It becomes visible only after 300 ms, so fast
 * loads don't flicker; its space is reserved from the start. Screen readers hear one polite
 * „Wczytuję…” and the container is aria-busy.
 */
export function LoadingState({
  label = pl.states.loading,
  className,
  variant = "list",
  rows = 3,
}: {
  label?: string;
  className?: string;
  variant?: SkeletonVariant;
  rows?: number;
}) {
  const visible = useDelayed(300);
  if (variant === "message") {
    // Waiting for an answer (AI, drafting): the words matter, so they stay visible.
    return (
      <div
        role="status"
        aria-busy="true"
        className={cn("flex min-w-0 items-center gap-3 py-4 text-muted-foreground", className)}
      >
        <LoaderCircle
          aria-hidden
          className="icon in-data-[preset=prosty]:animate-none motion-safe:animate-spin"
        />
        <span>{label}</span>
      </div>
    );
  }
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn("flex min-w-0 flex-col gap-(--gap) py-2", className)}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden className={cn("flex flex-col gap-(--gap)", !visible && "invisible")}>
        <Skeleton variant={variant} rows={rows} />
      </span>
    </div>
  );
}

function useDelayed(ms: number) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setOn(true), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return on;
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
    <div
      className={cn(
        "flex min-w-0 flex-col items-start gap-3 rounded-(--radius) border-2 border-border bg-(--color-surface-container-low) p-5",
        className,
      )}
    >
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
        "flex min-w-0 flex-col items-start gap-3 rounded-(--radius) border-2 border-border bg-(--color-danger-container) p-5",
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
