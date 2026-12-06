import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";

/**
 * Button on our tokens (PROJECT.md §12). Every size keeps the preset's minimum
 * tap target (--tap: 44 px, 56 px in Prosty); text may wrap at A++ instead of
 * overflowing (WCAG 1.4.10). Klarowny: 4 px corners in every preset, flat, bold labels.
 * Hover darkens toward the text colour, so it works in every theme.
 */
const buttonVariants = cva(
  [
    "group/button inline-flex max-w-full items-center justify-center gap-2 text-center font-bold",
    "rounded-(--radius-button) border-(length:--line-strong) border-transparent bg-clip-padding",
    "min-h-(--tap) min-w-(--tap) px-5 py-2 text-base leading-tight",
    "cursor-pointer transition-colors select-none",
    "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60",
    "aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--icon)",
  ].join(" "),
  {
    variants: {
      variant: {
        /** The one strong thing on a screen (Klarowny): solid action colour. */
        primary:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--text)_25%)] active:bg-[color-mix(in_oklab,var(--primary),var(--text)_40%)]",
        /** Outlined, no fill: everything that is not the main action. */
        secondary:
          "border-input bg-transparent text-foreground hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted),var(--text)_10%)] aria-pressed:border-primary aria-pressed:bg-(--primary-soft)",
        warm: "bg-(--warm) text-(--on-warm) hover:bg-[color-mix(in_oklab,var(--warm),var(--bg)_20%)]",
        /** Third-level action (Przeczytane, Nie tym razem, Przeczytaj na głos): still a button —
         *  thin outline in the strong line colour (≥ 3:1, 1.4.11), never bare text. */
        ghost:
          "border-(length:--line) border-input bg-transparent text-foreground hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted),var(--text)_10%)]",
        danger:
          "bg-(--danger) text-(--on-danger) hover:bg-[color-mix(in_oklab,var(--danger),var(--text)_20%)]",
        /** Navigation only (goes somewhere): action colour + underline, no box. Never an action. */
        link: "min-w-0 px-1 text-primary underline decoration-[0.08em] underline-offset-[0.2em] hover:decoration-[0.15em]",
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
  type,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /**
     * Sending: disabled (no double submit), `aria-busy`, a small spinner next to the unchanged
     * label. The spinner is static in Prosty and with reduced motion.
     */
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
      className={cn(buttonVariants({ variant, size, className }), pending && "cursor-progress")}
      disabled={asChild ? disabled : disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && !asChild ? (
        <>
          <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          {children}
        </>
      ) : (
        children
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
