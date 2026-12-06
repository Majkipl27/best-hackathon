import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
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
    "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 active:translate-y-px",
    "aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--icon)",
  ].join(" "),
  {
    variants: {
      variant: {
        /** The one filled action on a screen. */
        primary:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--text)_14%)]",
        /** Filled tonal + edge (≥ 3:1, WCAG 1.4.11): every other main action. */
        secondary:
          "border-(--color-control-edge) bg-(--color-action-tonal) text-(--color-on-action-tonal) hover:bg-[color-mix(in_oklab,var(--color-action-tonal),var(--text)_8%)] aria-pressed:bg-(--color-container-accent) aria-pressed:text-(--color-on-container-accent) contrast:aria-pressed:border-[3px]",
        /** Same as primary: kept for „Dziękuję” and event sign-up (one seed, one action colour). */
        warm: "bg-(--warm) text-(--on-warm) hover:bg-[color-mix(in_oklab,var(--warm),var(--text)_14%)]",
        /** Outlined: small and tertiary actions („Przeczytane”, „Nie tym razem”, „Wróć”). Never bare text. */
        ghost:
          "border-(--color-control-edge) bg-transparent text-foreground hover:bg-(--color-surface-container-high) aria-pressed:bg-(--color-action-tonal)",
        danger:
          "bg-(--danger) text-(--on-danger) hover:bg-[color-mix(in_oklab,var(--danger),var(--text)_14%)]",
        /** Navigation only (goes somewhere): accent text, underline, no box. Actions use a button style. */
        link: "min-w-0 rounded-(--radius-sm) px-1 text-(--color-link) underline underline-offset-4 hover:decoration-2",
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
  pending = false,
  disabled,
  type,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /**
     * Sending: disabled (no double submit), aria-busy, a small spinner replaces the leading
     * icon. Where the copy has a „…ing” label („Wysyłam…”, „Publikuję…”), the caller swaps it in. The spinner doesn't spin in Prosty or with reduced
     * motion (WCAG 2.3.3).
     */
    pending?: boolean;
  }) {
  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-pending={pending || undefined}
      // Never submit a form by accident.
      type={type ?? "button"}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cn(
        buttonVariants({ variant, size, className }),
        pending && "disabled:opacity-90 [&>svg:not([data-spinner])]:hidden",
      )}
      {...props}
    >
      {pending ? (
        <LoaderCircle
          aria-hidden
          data-spinner
          className="in-data-[preset=prosty]:animate-none motion-safe:animate-spin"
        />
      ) : null}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
