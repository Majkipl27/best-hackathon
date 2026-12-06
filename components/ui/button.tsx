import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";

/**
 * Button on our tokens (PROJECT.md §12). Every size keeps the preset's minimum
 * tap target (--tap: 44 px, 56 px in Prosty); text may wrap at A++ instead of
 * overflowing (WCAG 1.4.10). Shape follows the preset (pill in Młody).
 *
 * Gazeta rule: anything that DOES something looks pressable — filled (primary, warm,
 * danger) or outlined with a boundary ≥ 3:1 (secondary, ghost; WCAG 1.4.11). Only `link`
 * looks like text, and it is for going somewhere: ink text, accent underline.
 * `pending`: the action is being sent — disabled, aria-busy, spinner next to the label.
 */
const buttonVariants = cva(
  [
    "group/button inline-flex max-w-full items-center justify-center gap-2 text-center font-bold",
    "rounded-(--radius-button) border-2 border-transparent bg-clip-padding",
    "min-h-(--tap) min-w-(--tap) px-5 py-2 text-base",
    "cursor-pointer transition-colors select-none",
    "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60",
    "aria-busy:cursor-progress aria-busy:opacity-80",
    "aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--icon)",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--bg)_18%)] active:translate-y-px",
        secondary:
          "border-input bg-transparent text-foreground hover:bg-muted active:bg-(--primary-soft) aria-pressed:border-primary aria-pressed:bg-(--primary-soft)",
        warm: "bg-(--warm) text-(--on-warm) hover:bg-[color-mix(in_oklab,var(--warm),var(--bg)_15%)] active:translate-y-px",
        /** Tertiary action: lighter, but still a visible outline (never bare text). */
        ghost:
          "border-[1.5px] border-input bg-transparent text-foreground hover:bg-muted active:bg-(--primary-soft) aria-pressed:border-primary aria-pressed:bg-(--primary-soft)",
        danger:
          "bg-(--danger) text-(--on-danger) hover:bg-[color-mix(in_oklab,var(--danger),var(--bg)_15%)] active:translate-y-px",
        /** Navigation only (goes somewhere): looks like a link, not a button. */
        link: "min-w-0 border-0 px-1 text-foreground underline decoration-(--warm) decoration-2 underline-offset-4 hover:decoration-[3px]",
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
    /** Sending: disabled + aria-busy + spinner; the label stays the same. */
    pending?: boolean;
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
      disabled={asChild ? disabled : disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {pending ? (
            <LoaderCircle aria-hidden className="motion-safe:animate-spin" data-pending="" />
          ) : null}
          {children}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
