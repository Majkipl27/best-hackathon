import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";

/**
 * Button on our tokens (PROJECT.md §12). Every size keeps the preset's minimum
 * tap target (--tap: 44 px, 56 px in Prosty); text may wrap at A++ instead of
 * overflowing (WCAG 1.4.10). Shape follows the preset (pill in Młody).
 * Hover darkens toward the text colour, so it works in every theme.
 */
const buttonVariants = cva(
  [
    "group/button inline-flex max-w-full items-center justify-center gap-2 text-center font-bold",
    "rounded-(--radius-button) border-2 border-transparent bg-clip-padding",
    "min-h-(--tap) min-w-(--tap) px-5 py-2 text-base",
    "cursor-pointer transition-colors select-none",
    "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60",
    "aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--icon)",
  ].join(" "),
  {
    variants: {
      variant: {
        /** The one filled action on a screen. */
        primary:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--text)_14%)]",
        /** Filled tonal: every other action. Edge only in the contrast theme. */
        secondary:
          "border-(--color-control-border) bg-(--color-action-tonal) text-(--color-on-action-tonal) hover:bg-[color-mix(in_oklab,var(--color-action-tonal),var(--text)_8%)] aria-pressed:bg-(--color-container-accent) aria-pressed:text-(--color-on-container-accent) contrast:aria-pressed:border-[3px]",
        /** Same as primary: kept for „Dziękuję” and event sign-up (one seed, one action colour). */
        warm: "bg-(--warm) text-(--on-warm) hover:bg-[color-mix(in_oklab,var(--warm),var(--text)_14%)]",
        ghost:
          "text-foreground hover:bg-(--color-surface-container-high) aria-pressed:bg-(--color-action-tonal)",
        danger:
          "bg-(--danger) text-(--on-danger) hover:bg-[color-mix(in_oklab,var(--danger),var(--text)_14%)]",
        link: "min-w-0 px-1 text-primary underline underline-offset-4 hover:decoration-2",
      },
      size: {
        default: "",
        /** Main action on a screen: full width, a bit taller. */
        lg: "w-full min-h-[calc(var(--tap)+0.5rem)] text-lg",
        /** Same tap target, less padding (secondary actions in rows). */
        sm: "px-3 text-sm",
        /** Square, icon only. Needs aria-label (WCAG 1.1.1); prefer icon + text. */
        icon: "px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

function Button({
  className,
  variant = "primary",
  size = "default",
  asChild = false,
  type,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      // Never submit a form by accident.
      type={asChild ? undefined : (type ?? "button")}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
