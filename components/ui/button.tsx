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
    "rounded-(--radius-button) border-2 border-transparent bg-clip-padding [hyphens:manual]",
    "min-h-(--tap) min-w-(--tap) px-5 py-2 text-base",
    "cursor-pointer transition-colors select-none",
    "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60",
    "aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-(--icon)",
  ].join(" "),
  {
    variants: {
      variant: {
        /*
         * Lista + WCAG 1.4.11: every action looks pressable, with a boundary ≥ 3:1 against
         * the page and the groups. primary = filled tint; secondary = white with a 2 px tint
         * outline; ghost (tertiary) = outline in the control colour; danger = filled.
         * link / nav = navigation only (tint text, underline or a chevron), never actions.
         * Contrast theme: black fill or 2 px black outline, white / black text.
         */
        primary:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--text)_15%)] active:bg-[color-mix(in_oklab,var(--primary),var(--text)_28%)]",
        secondary:
          "border-primary bg-card text-primary hover:bg-(--primary-soft) active:bg-[color-mix(in_oklab,var(--primary-soft),var(--primary)_18%)] aria-pressed:bg-(--primary-soft) contrast:border-foreground contrast:text-foreground",
        warm: "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--text)_15%)] active:bg-[color-mix(in_oklab,var(--primary),var(--text)_28%)]",
        ghost:
          "border-input bg-card text-primary hover:bg-muted active:bg-[color-mix(in_oklab,var(--surface-2),var(--text)_10%)] aria-pressed:border-primary aria-pressed:bg-(--primary-soft) contrast:border-foreground contrast:text-foreground",
        danger:
          "bg-(--danger) text-(--on-danger) hover:bg-[color-mix(in_oklab,var(--danger),var(--text)_15%)] active:bg-[color-mix(in_oklab,var(--danger),var(--text)_28%)]",
        link: "min-w-0 px-1 text-primary underline decoration-[1.5px] underline-offset-4 hover:decoration-[3px] active:opacity-75 contrast:text-foreground",
        /* Header navigation („Wróć”, „Pomoc / Zgłoś problem”): link look with a chevron / icon. */
        nav: "min-w-0 px-1 text-primary hover:underline hover:underline-offset-4 active:opacity-75 contrast:text-foreground",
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
     * Sending (UI refresh): disabled (no double submit), `aria-busy`, a small loader icon next
     * to the unchanged label. The icon is static in Prosty and with reduced motion.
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
      disabled={asChild ? undefined : disabled || pending}
      aria-busy={pending || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {asChild || !pending ? (
        children
      ) : (
        <>
          <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          {children}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
