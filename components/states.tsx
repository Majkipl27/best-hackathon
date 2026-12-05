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
    <div role="status" className={cn("flex min-w-0 flex-col gap-3 py-6", className)}>
      <span className="flex items-center gap-3 text-muted-foreground">
        <LoaderCircle aria-hidden className="icon motion-safe:animate-spin" />
        <span>{label}</span>
      </span>
      {/* A few lines „being typeset”: shows where content will appear (static in Prosty). */}
      <span aria-hidden className="flex flex-col gap-2.5">
        <span className="typeset-line h-[1.1em] w-3/5" />
        <span className="typeset-line w-full" />
        <span className="typeset-line w-11/12" />
        <span className="typeset-line w-2/3" />
      </span>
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
