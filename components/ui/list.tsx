import * as React from "react";
import Link from "next/link";
import { cn } from "cn";
import { ChevronRight } from "lucide-react";

/**
 * Grouped inset list (UI refresh „Lista”): one white group on the grey page, rows divided by
 * hairlines, a chevron on rows that open something. Contrast theme: 2 px black outline and
 * black separators (tokens). Focus rings are drawn inside the group (tokens.css).
 */
export function ListGroup({
  className,
  as: Comp = "ul",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "ul" | "ol" | "div" | "section" }) {
  return (
    <Comp
      className={cn(
        "lista-group flex min-w-0 flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card text-card-foreground [border:var(--group-border)]",
        className,
      )}
      {...props}
    />
  );
}

/** Padding of a row, for rows that aren't a single link (e.g. a row with its own buttons). */
export const rowPadding = "px-(--row-pad-x) py-(--row-pad-y)";

/**
 * One row. With `href` the whole row is the link (chevron on the right); without it, a plain
 * row. `leading` = icon square or date; `trailing` = extra text before the chevron.
 */
export function ListRow({
  href,
  leading,
  trailing,
  onClick,
  className,
  children,
  as: Comp = "li",
}: {
  href?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
  as?: "li" | "div";
}) {
  const inner = (
    <>
      {leading ? <span className="flex shrink-0 self-start">{leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</span>
      {trailing ? <span className="shrink-0 text-muted-foreground">{trailing}</span> : null}
      {href ? <ChevronRight aria-hidden className="icon shrink-0 text-muted-foreground" /> : null}
    </>
  );
  const base = cn("flex min-h-(--tap) min-w-0 items-center gap-3", rowPadding);
  return (
    <Comp className={cn("min-w-0", !href && base, className)}>
      {href ? (
        <Link
          href={href}
          onClick={onClick}
          className={cn(
            base,
            "hover:bg-[color-mix(in_oklab,var(--surface),var(--text)_4%)] active:bg-[color-mix(in_oklab,var(--surface),var(--text)_9%)]",
          )}
        >
          {inner}
        </Link>
      ) : (
        inner
      )}
    </Comp>
  );
}

/** Small square with an icon at the start of a row (category, kind of notification). */
export function RowIcon({
  children,
  tone = "quiet",
  className,
}: {
  children: React.ReactNode;
  tone?: "quiet" | "tint";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-[2.25rem] shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.65)] [&_svg]:size-[1.25rem]",
        tone === "tint" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        "contrast:bg-card contrast:text-foreground contrast:[border:2px_solid_#000]",
        className,
      )}
    >
      {children}
    </span>
  );
}
