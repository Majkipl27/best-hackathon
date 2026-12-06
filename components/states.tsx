"use client";

import { cn } from "cn";
import { useEffect, useState } from "react";
import { CircleExclamationPoint, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pl } from "@/lib/copy/pl";

/** Every screen has loading, empty and error states (§20). None auto-dismiss (WCAG 2.2.1). */

type SkeletonLayout = "list" | "detail" | "form";

/** Grey blocks in the shape of what is coming (no layout jump when the data arrives). */
function Skeleton({ layout, rows }: { layout: SkeletonLayout; rows: number }) {
  if (layout === "form") {
    return (
      <span aria-hidden className="flex flex-col gap-5">
        {Array.from({ length: rows }, (_, i) => (
          <span key={i} className="flex flex-col gap-2">
            <span className="typeset-line w-1/3" />
            <span className="typeset-line h-(--tap) w-full" />
          </span>
        ))}
        <span className="typeset-line h-(--tap) w-1/2" />
      </span>
    );
  }
  if (layout === "detail") {
    return (
      <span aria-hidden className="flex flex-col gap-3">
        <span className="typeset-line w-1/4" />
        {Array.from({ length: rows + 1 }, (_, i) => (
          <span key={i} className="flex items-center gap-3">
            <span className="typeset-line size-(--icon) shrink-0" />
            <span className={i % 2 ? "typeset-line w-1/2" : "typeset-line w-3/4"} />
          </span>
        ))}
        <span className="typeset-line mt-2 w-full" />
        <span className="typeset-line w-11/12" />
        <span className="typeset-line mt-2 h-(--tap) w-1/2" />
      </span>
    );
  }
  return (
    <span aria-hidden className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="rule-top flex flex-col gap-2.5 pt-4 pb-4">
          <span className="typeset-line w-1/4" />
          <span className="typeset-line h-[1.3em] w-3/4" />
          <span className="typeset-line w-full" />
          <span className="typeset-line w-2/3" />
        </span>
      ))}
    </span>
  );
}

/**
 * Loading: the words for screen readers at once (polite status, aria-busy), and after
 * 300 ms — so fast loads don't flicker — a skeleton shaped like the screen (`layout`):
 * ruled list items, a detail page, or a form. Static in Prosty and with reduced motion.
 */
export function LoadingState({
  label = pl.states.loading,
  layout = "list",
  rows = 3,
  className,
}: {
  label?: string;
  layout?: SkeletonLayout;
  rows?: number;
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
      aria-live="polite"
      aria-busy="true"
      className={cn("flex min-w-0 flex-col gap-3 py-2", className)}
    >
      <span className={cn("flex items-center gap-3 text-muted-foreground", !shown && "sr-only")}>
        <LoaderCircle aria-hidden className="icon motion-safe:animate-spin" />
        <span>{label}</span>
      </span>
      {shown ? <Skeleton layout={layout} rows={rows} /> : null}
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
    <div className={cn("rule-top flex min-w-0 flex-col items-start gap-2 pt-5 pb-2", className)}>
      <Inbox aria-hidden className="icon text-muted-foreground" />
      <p className="font-serif text-xl font-bold">{title}</p>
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
        // A boxed notice is reserved for problems: ink box with a thick danger edge.
        "flex min-w-0 flex-col items-start gap-3 border-l-[6px] border-(--danger) bg-(--surface) py-4 pr-4 pl-5",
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
