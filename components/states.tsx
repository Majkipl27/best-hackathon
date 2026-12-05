import { cn } from "cn";
import { CircleExclamationPoint, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pl } from "@/lib/copy/pl";

/** Every screen has loading, empty and error states (§20). None auto-dismiss (WCAG 2.2.1). */

export function LoadingState({
  label = pl.states.loading,
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn("flex min-w-0 items-center gap-3 py-6 text-muted-foreground", className)}
    >
      <LoaderCircle aria-hidden className="icon motion-safe:animate-spin" />
      <span>{label}</span>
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
