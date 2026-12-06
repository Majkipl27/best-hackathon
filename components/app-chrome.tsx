"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "cn";
import {
  ArrowLeft,
  CalendarDays,
  House,
  LifeBuoy,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  UserRound,
} from "lucide-react";
import { NotificationsBell } from "@/components/notifications-bell";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/components/use-notifications";
import { pl } from "@/lib/copy/pl";

const isVisible = (el: Element | null): el is HTMLElement =>
  !!el &&
  el instanceof HTMLElement &&
  (!!el.offsetParent || getComputedStyle(el).position === "fixed");

/** The screen's visible h1 (Next keeps earlier screens in the DOM, hidden). */
function visibleH1(): HTMLElement | null {
  return [...document.querySelectorAll<HTMLElement>("main h1")].find(isVisible) ?? null;
}

/**
 * Put keyboard and screen-reader users at the top of the new content: focus the visible h1
 * (or <main>). Use after a step change inside one screen; RouteFocus does it on route changes.
 */
export function focusPageHeading() {
  const h = visibleH1();
  const target = h ?? document.getElementById("main");
  if (!target) return;
  if (h && !h.hasAttribute("tabindex")) h.tabIndex = -1;
  target.focus();
}

/**
 * Next.js doesn't move focus on client-side navigation, so after „Dalej” or a link the focus
 * falls to <body> (hidden previous screen) and screen readers say nothing. On each route change
 * this waits for the new h1 and focuses it, but only when focus was lost (on <body>, on a
 * hidden element, or still on the link that navigated): screens that focus something on purpose
 * (a status message, a form field) keep it.
 */
export function RouteFocus() {
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    // First load (and Strict Mode's second run): the browser starts at the top and the skip
    // link comes first. Only a real route change moves focus.
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const startEl = document.activeElement;
    const startH1 = visibleH1()?.textContent ?? null;
    let tries = 0;
    const id = window.setInterval(() => {
      tries++;
      const h = visibleH1();
      if ((!h || h.textContent === startH1) && tries < 40) return; // new screen not rendered yet
      window.clearInterval(id);
      const ae = document.activeElement;
      const lost = !ae || ae === document.body || !isVisible(ae) || ae === startEl;
      if (lost) focusPageHeading();
    }, 50);
    return () => window.clearInterval(id);
  }, [pathname]);
  return null;
}

/** „Przejdź do treści”: first focusable element on every page (WCAG 2.4.1). */
export function SkipLink({ target = "main" }: { target?: string }) {
  return (
    <a href={`#${target}`} className="skip-link">
      {pl.common.skipToContent}
    </a>
  );
}

/** „Wróć”: on every screen in Prosty (no nav bar there), optional elsewhere. */
export function BackButton({ href, className }: { href?: string; className?: string }) {
  const router = useRouter();
  if (href) {
    return (
      <Button asChild variant="ghost" className={cn("px-3", className)}>
        <Link href={href}>
          <ArrowLeft aria-hidden />
          <span>{pl.common.back}</span>
        </Link>
      </Button>
    );
  }
  return (
    <Button variant="ghost" onClick={() => router.back()} className={cn("px-3", className)}>
      <ArrowLeft aria-hidden />
      <span>{pl.common.back}</span>
    </Button>
  );
}

/** „Pomoc / Zgłoś problem”: same place on every screen (WCAG 3.2.6). */
export function HelpLink({ href = "/pomoc", className }: { href?: string; className?: string }) {
  // A link (it goes somewhere), not a pill: icon + underlined link-colour text. Tight icon gap
  // and padding (em-based) so it stays on one line at 390 px even in Prosty A++; it wraps only
  // when it can't fit at all (320 px at A++, or with user text spacing, WCAG 1.4.12).
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-(--tap) min-w-0 items-center gap-[0.3em] rounded-(--radius-sm) px-0.5 text-sm font-bold text-(--color-link) underline underline-offset-4 hover:decoration-2",
        className,
      )}
    >
      <LifeBuoy aria-hidden className="size-[1.15em] shrink-0" />
      <span>{pl.common.helpAndReport}</span>
    </Link>
  );
}

/**
 * Top bar of every page header, always in this order (WCAG 3.2.6, and the Tab order matches what
 * you see): „Wróć”, „Pomoc / Zgłoś problem” left-aligned at the content edge, the bell on the
 * right. One row when all fit. When they don't, „Wróć” takes the first row and help + bell share
 * the second; if even those two don't fit, the bell drops to its own row, still on the right.
 */
function HeaderBar({ back, help = true }: { back?: boolean | string; help?: boolean }) {
  return (
    <div className="@container/hdr">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {back ? (
          <>
            <BackButton className="shrink-0" href={typeof back === "string" ? back : undefined} />
            {/* Line break after „Wróć” until the three fit on one row (~ 30 rem of header). */}
            <span aria-hidden className="h-0 basis-full @min-[30rem]/hdr:hidden" />
          </>
        ) : null}
        {help ? <HelpLink /> : null}
        <NotificationsBell className="ml-auto" />
      </div>
    </div>
  );
}

/** Header actions without „Wróć” (the home page): help left, bell right. */
export function HeaderActions({ help = true }: { help?: boolean }) {
  return <HeaderBar help={help} />;
}

/** Screen header: the top bar („Wróć”, help, bell), then the page title. */
export function PageHeader({
  title,
  back,
  help = true,
  children,
}: {
  title: React.ReactNode;
  /** true = history back; string = link. */
  back?: boolean | string;
  /** „Pomoc / Zgłoś problem” link (off on /pomoc itself). */
  help?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-2 pb-4">
      <HeaderBar back={back} help={help} />
      <h1 className="text-3xl font-bold">{title}</h1>
      {children}
    </header>
  );
}

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: pl.nav.home, icon: House },
  { href: "/ogloszenia", label: pl.nav.announcements, icon: Megaphone },
  { href: "/wydarzenia", label: pl.nav.events, icon: CalendarDays },
  { href: "/rozmowy", label: pl.nav.messages, icon: MessageCircle },
  { href: "/profil", label: pl.nav.profile, icon: UserRound },
];

/**
 * Bottom nav, 5 items, icon + label (Młody / Standard). Hidden in Prosty by
 * CSS, so it never flashes there. Height matches --bottom-nav-h (WCAG 2.4.11).
 */
export function BottomNav({
  items = NAV_ITEMS,
  preview = false,
  previewBadge = 0,
}: {
  items?: NavItem[];
  /** Static, labelled copy for /design-system (not fixed, not hidden in Prosty). */
  preview?: boolean;
  /** Preview only: unread count to show on „Start” (the real one comes from notifications). */
  previewBadge?: number;
}) {
  const pathname = usePathname();
  const { unread } = useNotifications();
  // Sign-in and onboarding are one path forward: no nav there.
  if (!preview && pathname.startsWith("/start")) return null;
  return (
    <nav
      aria-label={preview ? pl.nav.labelPreview : pl.nav.label}
      className={cn(
        "border-t-2 border-border bg-(--color-surface-container)",
        preview
          ? "rounded-(--radius) border-2"
          : "fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] in-data-[preset=prosty]:hidden",
      )}
    >
      <ul className="mx-auto flex max-w-2xl">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          // New notifications are listed on the home page, so the count sits on „Start”.
          const badge = href === "/" ? (preview ? previewBadge : unread.length) : 0;
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group/nav flex min-h-[calc(var(--tap)+1rem)] flex-col items-center justify-center gap-1 px-0 py-1.5",
                  active
                    ? "font-bold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {/* Active = a tonal pill behind the icon + bold label (shape, not colour alone). */}
                <span
                  className={cn(
                    "relative flex h-8 w-14 items-center justify-center rounded-full border-2",
                    active
                      ? "border-(--color-control-edge) bg-(--color-action-tonal) text-(--color-on-action-tonal)"
                      : "border-transparent group-hover/nav:bg-(--color-surface-container-high)",
                  )}
                >
                  <Icon aria-hidden className="icon" strokeWidth={active ? 2.5 : 2} />
                  {badge ? (
                    <span
                      aria-hidden
                      className="absolute -top-1 right-1 flex min-w-[1.4em] items-center justify-center rounded-full border-2 border-(--color-surface-container) bg-(--color-action-primary) px-1 text-xs leading-tight font-bold text-(--color-on-action-primary)"
                    >
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                </span>
                {/* No hyphenation: one-word labels fit at A and A+; only A++ may break them. */}
                <span className="max-w-full text-center text-[0.78rem] leading-tight tracking-[-0.01em] [overflow-wrap:normal] in-data-[font=3]:text-[0.7rem] in-data-[font=3]:[overflow-wrap:anywhere]">
                  {label}
                  {badge ? <span className="sr-only">{pl.nav.unread(badge)}</span> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Big home tile for Prosty (§12.2): icon, title, one-line hint; the whole tile is the link.
 * „primary” is the one prominent extended action (filled); the others are tonal and quiet.
 * Icon sits above the title so the title gets the full width and never splits mid-word.
 */
export function HomeTile({
  href,
  icon: Icon,
  title,
  hint,
  tone = "primary",
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  hint?: string;
  /** "warm" is kept for older markup and renders as tonal. */
  tone?: "primary" | "warm" | "tonal" | "plain";
}) {
  const filled = tone === "primary";
  return (
    <Link
      href={href}
      className={cn(
        "flex min-w-0 flex-col items-start gap-2 rounded-(--radius-tile) border-2",
        filled ? "border-(--color-control-border)" : "border-(--color-control-edge)",
        filled
          ? "min-h-[8.5rem] bg-primary p-5 text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--text)_12%)] in-data-[font=3]:p-4"
          : "min-h-[5.5rem] p-4 in-data-[font=3]:p-3",
        (tone === "warm" || tone === "tonal") &&
          "bg-(--color-action-tonal) text-(--color-on-action-tonal) hover:bg-[color-mix(in_oklab,var(--color-action-tonal),var(--text)_8%)]",
        tone === "plain" &&
          "bg-(--color-surface-container) text-foreground hover:bg-(--color-surface-container-high)",
        filled && "contrast:border-[3px]",
      )}
    >
      <Icon aria-hidden className={cn("shrink-0", filled ? "size-[2.25rem]" : "size-[1.75rem]")} />
      <span className="flex w-full min-w-0 flex-col">
        <span className="text-2xl font-bold">{title}</span>
        {hint ? <span className="text-base">{hint}</span> : null}
      </span>
    </Link>
  );
}

/**
 * Content block (Klarowny layout). By default a full-width row on the page, closed by a hairline:
 * put rows in a list with a top hairline (`border-t-(length:--line) border-(--color-outline-variant)`) and they read as one list, with no
 * boxes. Given a background class (`bg-…`) it becomes an inset panel instead: a white or tinted
 * surface with rounded corners, for the few things that must stand apart (support, scam warning,
 * a published announcement). The contrast theme gives panels a black edge.
 */
export function Card({
  className,
  as: Comp = "div",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" | "li" }) {
  const panel = /(^|\s)bg-/.test(className ?? "");
  return (
    <Comp
      className={cn(
        "flex min-w-0 flex-col gap-3 text-foreground",
        panel
          ? "rounded-(--radius-card) border-2 border-(--color-control-border) p-4 in-data-[font=3]:p-3 sm:p-5 contrast:border-(length:--line-strong)"
          : "border-b-(length:--line) border-(--color-outline-variant) py-5 in-data-[font=3]:py-4 [header+&]:pt-0",
        className,
      )}
      {...props}
    />
  );
}
