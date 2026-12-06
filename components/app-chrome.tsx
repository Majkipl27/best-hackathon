"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "cn";
import {
  CalendarDays,
  ChevronLeft,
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
      <Button asChild variant="nav" className={cn("-ml-2 gap-1 px-1", className)}>
        <Link href={href}>
          <ChevronLeft aria-hidden />
          <span>{pl.common.back}</span>
        </Link>
      </Button>
    );
  }
  return (
    <Button
      variant="nav"
      onClick={() => router.back()}
      className={cn("-ml-2 gap-1 px-1", className)}
    >
      <ChevronLeft aria-hidden />
      <span>{pl.common.back}</span>
    </Button>
  );
}

/** „Pomoc / Zgłoś problem”: same place on every screen (WCAG 3.2.6). */
export function HelpLink({ href = "/pomoc", className }: { href?: string; className?: string }) {
  return (
    <Button
      asChild
      variant="nav"
      size="sm"
      className={cn(
        "-mr-1 justify-end text-right font-bold [overflow-wrap:normal] underline decoration-[1.5px] underline-offset-4 max-sm:in-data-[font=3]:[&>svg]:hidden",
        className,
      )}
    >
      <Link href={href}>
        <LifeBuoy aria-hidden />
        {/* Wraps only after „/”, never inside „Zgłoś problem” (Prosty A++ at 320 px). */}
        <span>
          {pl.common.helpAndReport.split(" / ").map((part, i, all) => (
            <Fragment key={part}>
              <span className="whitespace-nowrap">{i < all.length - 1 ? `${part} /` : part}</span>
              {i < all.length - 1 ? " " : null}
            </Fragment>
          ))}
        </span>
      </Link>
    </Button>
  );
}

/**
 * Top right of every header (WCAG 3.2.6, same place on every screen): the notifications bell
 * and „Pomoc / Zgłoś problem”. In a tight Prosty A++ header they stack, still top right.
 */
export function HeaderActions({ help = true }: { help?: boolean }) {
  return (
    <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-start justify-end gap-x-2 gap-y-1 in-data-[preset=prosty]:min-w-auto max-sm:in-data-[preset=prosty]:w-min">
      <NotificationsBell />
      {help ? <HelpLink /> : null}
    </div>
  );
}

/** Screen header: back (optional) + bell and help on one row, then the page title. */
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
    <header className="flex flex-col gap-2 pb-1">
      {/* Back on the left, bell and help on the right; help wraps under the bell. In Prosty
          the bell carries a word, so when back and bell don't fit (A++ on a phone) the right
          cluster moves to its own line, still right-aligned. */}
      <div className="flex items-start justify-between gap-x-3 gap-y-2 in-data-[preset=prosty]:flex-wrap">
        {back ? (
          <BackButton href={typeof back === "string" ? back : undefined} className="shrink-0" />
        ) : (
          <span />
        )}
        <HeaderActions help={help} />
      </div>
      <h1 className="lista-title mt-1">{title}</h1>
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
        "border-t border-border bg-card contrast:border-t-2",
        preview
          ? "rounded-(--radius) border"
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
                  "flex min-h-[calc(var(--tap)+1rem)] flex-col items-center justify-center gap-1 px-0.5 py-1.5",
                  active ? "font-bold text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="relative">
                  <Icon aria-hidden className="icon" strokeWidth={active ? 2.5 : 2} />
                  {badge ? (
                    <span
                      aria-hidden
                      className="absolute -top-1.5 -right-2.5 flex min-w-[1.4em] items-center justify-center rounded-full border-2 border-card bg-primary px-1 text-[min(0.75rem,13px)] leading-tight font-bold text-primary-foreground"
                    >
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    /* Tab labels keep one line at every font size (no „Wydarze-nia”). */
                    "max-w-full truncate text-center text-[min(0.75rem,13px)] leading-tight",
                    active && "contrast:underline contrast:underline-offset-4",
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
 * Big home row for Prosty (§12.2): icon square + title + one-line hint + chevron; the whole
 * row is the link. `tone` picks the icon square: tint for the main action, quiet otherwise.
 * The title never breaks mid-word; at A++ on a narrow phone the icon moves above it.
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
        "group relative flex min-h-[6rem] min-w-0 items-center gap-3 rounded-(--radius) bg-card p-4 max-sm:in-data-[font=3]:px-3 text-foreground [border:var(--group-border)] hover:bg-[color-mix(in_oklab,var(--surface),var(--text)_4%)] active:bg-[color-mix(in_oklab,var(--surface),var(--text)_9%)]",
      )}
    >
      {/* Icon and text wrap inside their own box (icon above at A++ on a phone); the chevron
          always stays on the right. */}
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 max-sm:in-data-[font=3]:flex-col max-sm:in-data-[font=3]:items-start">
        <span
          aria-hidden
          className={cn(
            "flex size-[3rem] shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.8)] max-sm:in-data-[font=3]:size-[2.25rem]",
            tone === "plain" ? "bg-muted text-foreground" : "bg-primary text-primary-foreground",
          )}
        >
          <Icon className="size-[1.75rem] max-sm:in-data-[font=3]:size-[1.25rem]" />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="text-xl leading-tight font-bold [overflow-wrap:normal] [hyphens:manual] max-sm:in-data-[font=3]:text-[1.0625rem]">
            {title}
          </span>
          {hint ? <span className="text-base text-muted-foreground">{hint}</span> : null}
        </span>
      </span>
      {/* At A++ on a phone the icon sits above the title, so the chevron moves up beside the
          icon and the title gets the whole width. */}
      <ChevronRight
        aria-hidden
        className="icon shrink-0 text-muted-foreground max-sm:in-data-[font=3]:absolute max-sm:in-data-[font=3]:top-[calc(1rem+1.125rem)] max-sm:in-data-[font=3]:right-3 max-sm:in-data-[font=3]:-translate-y-1/2"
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
        "flex min-w-0 flex-col gap-3 rounded-(--radius) bg-card p-4 text-card-foreground [border:var(--group-border)]",
        className,
      )}
      {...props}
    />
  );
}
