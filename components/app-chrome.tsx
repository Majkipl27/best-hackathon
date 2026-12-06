"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "cn";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  House,
  LifeBuoy,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationsBell } from "@/components/notifications";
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
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      // No nowrap: the group moves to its own line first; at 320 px + A++ the label may wrap.
      className={cn(
        "ml-auto px-2 text-left text-sm font-bold text-foreground max-sm:in-data-[font=3]:text-xs",
        className,
      )}
    >
      <Link href={href}>
        <LifeBuoy aria-hidden className="size-[1.15em]" />
        <span>{pl.common.helpAndReport}</span>
      </Link>
    </Button>
  );
}

/** Screen header: back (optional) + help on one row, then the page title. */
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
    <header className="flex flex-col gap-3 pb-2">
      {/* Top strip: back on the left, help on the right; the help moves to its own line
          (still right-aligned) when both don't fit, never under the back link. */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        {back ? <BackButton href={typeof back === "string" ? back : undefined} /> : null}
        {/* Right-hand group, the same on every screen: help, then the notifications bell. */}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          {help ? <HelpLink className="ml-0" /> : null}
          <NotificationsBell />
        </div>
      </div>
      <h1 className="rule-strong pb-3 text-3xl">{title}</h1>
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
        "border-t-(length:--rule-width) border-(--rule-strong) bg-background",
        preview
          ? "border-2"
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
                  "flex min-h-[calc(var(--tap)+1rem)] flex-col items-center justify-center gap-0.5 border-t-[3px] px-0.5 py-1 text-[0.8125rem] in-data-[font=3]:text-[0.6875rem]",
                  active
                    ? "border-(--warm) font-bold text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="relative">
                  <Icon aria-hidden className="icon" strokeWidth={active ? 2.5 : 2} />
                  {badge ? (
                    <span
                      aria-hidden
                      className="absolute -top-1.5 -right-2.5 flex min-w-[1.4em] items-center justify-center rounded-full border-2 border-background bg-(--warm) px-1 text-xs leading-tight font-bold text-(--on-warm)"
                    >
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    // One word per label: no hyphens („Wydarze-nia”); the small size keeps it on
                    // one line, and with enlarged text spacing (1.4.12) it may wrap, never clip.
                    "max-w-full text-center leading-tight [overflow-wrap:anywhere]",
                  )}
                >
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
 * Big home tile for Prosty (§12.2): a front-page index entry. The main one is set in ink
 * (one bold block per screen), the others are ruled entries with a serif headline.
 * Icon + title + one-line hint; the whole tile is the link.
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
  tone?: "primary" | "warm" | "plain";
}) {
  return (
    <Link
      href={href}
      className={cn(
        // Narrow screen at A++: the icon sits above the title, so the title gets the full width.
        "group flex min-h-[6.5rem] min-w-0 items-center gap-4 rounded-(--radius) px-4 py-4 max-sm:in-data-[font=3]:flex-col max-sm:in-data-[font=3]:items-start max-sm:in-data-[font=3]:gap-1 max-sm:in-data-[font=3]:px-3 sm:px-5",
        tone === "primary"
          ? "bg-primary text-primary-foreground"
          : "border-(length:--rule-width) border-(--rule-strong) text-foreground hover:bg-muted",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "size-[2.25rem] shrink-0 max-sm:in-data-[font=3]:size-[1.75rem]",
          tone === "warm" && "text-(--warm)",
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-serif text-2xl leading-tight font-bold max-sm:in-data-[font=3]:text-xl">
          {title}
        </span>
        {hint ? <span className="text-base">{hint}</span> : null}
      </span>
      <ChevronRight
        aria-hidden
        className="icon shrink-0 opacity-80 max-sm:in-data-[font=3]:hidden"
      />
    </Link>
  );
}

export function Card({
  className,
  as: Comp = "div",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" | "li" }) {
  return (
    <Comp
      className={cn(
        // An item on the page, not a box: a hairline above, the text aligned with the page.
        "rule-top flex min-w-0 flex-col gap-3 pt-4 pb-2 text-foreground",
        className,
      )}
      {...props}
    />
  );
}
