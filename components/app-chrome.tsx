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
      <Button asChild variant="link" className={cn("-ml-1", className)}>
        <Link href={href}>
          <ArrowLeft aria-hidden />
          <span>{pl.common.back}</span>
        </Link>
      </Button>
    );
  }
  return (
    <Button variant="link" onClick={() => router.back()} className={cn("-ml-1", className)}>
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
      variant="link"
      size="sm"
      className={cn("-ml-1 min-w-0 justify-start px-1 text-left", className)}
    >
      <Link href={href}>
        <LifeBuoy aria-hidden className="max-sm:hidden" />
        {/* One line even in Prosty A++ at 320 px: the label is capped by the screen width. */}
        <span className="in-data-[preset=prosty]:text-[min(1em,5.2vw)] in-data-[preset=prosty]:whitespace-nowrap max-sm:in-data-[font=3]:text-[min(1em,5.2vw)] max-sm:in-data-[font=3]:whitespace-nowrap">
          {pl.common.helpAndReport}
        </span>
      </Link>
    </Button>
  );
}

/**
 * The bar above every screen's title, the same on every screen (WCAG 3.2.6). DOM and visual
 * order are the same everywhere: „Wróć” (if any), „Pomoc / Zgłoś problem”, the bell.
 * Standard / Młody: one row — back and help at the left edge, the bell in the top-right corner.
 * Prosty, and A++ on a phone: full-width rows, all left-aligned, one item per line, so nothing
 * has to squeeze or wrap mid-label.
 */
export function HeaderBar({ back, help = true }: { back?: boolean | string; help?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-x-2 gap-y-1",
        "in-data-[preset=prosty]:flex-col in-data-[preset=prosty]:items-start",
        "max-sm:in-data-[font=3]:flex-col max-sm:in-data-[font=3]:items-start",
      )}
    >
      {back ? (
        <BackButton href={typeof back === "string" ? back : undefined} className="shrink-0" />
      ) : null}
      {help ? <HelpLink /> : null}
      <NotificationsBell className="ml-auto in-data-[preset=prosty]:ml-0 max-sm:in-data-[font=3]:ml-0" />
    </div>
  );
}

/** Screen header: the bar (back, help, bell), then the page title. */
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
        "border-t-(length:--line-strong) border-input bg-background",
        preview
          ? "rounded-(--radius) border-(length:--line-strong)"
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
                  "relative flex min-h-[calc(var(--tap)+1rem)] flex-col items-center justify-center gap-0.5 px-0.5 py-1",
                  // Active tab: a 4 px bar on top in the action colour + bold label.
                  active
                    ? "font-bold text-primary before:absolute before:inset-x-1 before:top-0 before:h-1 before:bg-primary"
                    : "text-foreground hover:underline",
                )}
              >
                <span className="relative">
                  <Icon aria-hidden className="icon" strokeWidth={active ? 2.5 : 2} />
                  {badge ? (
                    <span
                      aria-hidden
                      className="absolute -top-1.5 -right-2.5 flex min-w-[1.4em] items-center justify-center rounded-full border-(length:--line-strong) border-card bg-(--warm) px-1 text-xs leading-tight font-bold text-(--on-warm)"
                    >
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                </span>
                <span
                  // Never split a word („Wydarze-nia”): one line, sized to fit five tabs at 320 px.
                  className="max-w-full text-center text-[min(0.8125rem,3.3vw)] leading-tight whitespace-nowrap"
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
 * Big home tile for Prosty (§12.2): icon + title + one-line hint, whole tile is the link.
 * Klarowny: the main action is a solid block in the action colour; the others are plain
 * outlined blocks. A chevron says „this goes somewhere”.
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
        "flex min-h-[6rem] min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-(--radius) p-4 sm:p-5",
        tone === "primary"
          ? "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--text)_25%)]"
          : "border-(length:--line-strong) border-input bg-background text-foreground hover:bg-muted",
      )}
    >
      <Icon
        aria-hidden
        className="size-[2.25rem] shrink-0 max-sm:in-data-[font=3]:size-[1.75rem]"
      />
      {/* Too narrow for icon + title side by side (A++ on a phone)? The title takes its own line
          instead of breaking words. */}
      <span className="flex min-w-[min(100%,11rem)] flex-1 flex-col">
        {/* Capped by the screen width so „Porozmawiajmy” fits one line even at A++ on a phone. */}
        <span className="text-[min(var(--text-2xl),8.5vw)] leading-tight font-bold">{title}</span>
        {hint ? <span className="text-base">{hint}</span> : null}
      </span>
      <ChevronRight
        aria-hidden
        className="icon ml-auto shrink-0 max-sm:in-data-[font=3]:hidden"
        strokeWidth={2.5}
      />
    </Link>
  );
}

/**
 * A block of content. Klarowny has no boxed cards: a block is a full-width row with a divider
 * under it. A block given a background (`bg-…`) is an inset panel instead: tinted, with a thick
 * left rule, for the one thing on a screen that must stand out (never more than one).
 */
export function Card({
  className,
  as: Comp = "div",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" | "li" }) {
  return (
    <Comp
      className={cn(
        "flex min-w-0 flex-col gap-3 text-card-foreground",
        /\bbg-/.test(className ?? "")
          ? "border-l-[6px] border-primary p-4 sm:p-5 contrast:border-(length:--line-strong) contrast:border-l-[6px] contrast:border-black"
          : "border-b-(length:--line) border-border py-6",
        className,
      )}
      {...props}
    />
  );
}
