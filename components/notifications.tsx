"use client";

import Link from "next/link";
import { cn } from "cn";
import { useEffect, useId, useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  CircleCheck,
  HandHeart,
  Heart,
  type LucideIcon,
  MessageCircle,
  PhoneCall,
  X,
} from "lucide-react";

import { Card } from "@/components/app-chrome";
import { Button } from "@/components/ui/button";
import { useMe } from "@/components/use-me";
import { useNotifications } from "@/components/use-notifications";
import { markNotificationsRead } from "@/lib/api/account";
import { pl } from "@/lib/copy/pl";
import type { Notification, NotificationKind } from "@/lib/types";

const id = (n: Notification, key: string) => {
  const v = n.params[key];
  return v === undefined || v === "" ? null : encodeURIComponent(String(v));
};

/** Where a notification leads (links agreed with Matching and Events in STATUS.md). */
export function notificationHref(n: Notification): string {
  const connection = id(n, "connectionId");
  const event = id(n, "eventId");
  switch (n.kind) {
    case "connection_offered":
    case "connection_accepted":
    case "connection_declined":
    case "connection_cancelled":
    case "message_new":
    case "meeting_reminder":
      return connection ? `/rozmowy/${connection}` : "/rozmowy";
    case "confirm_prompt":
    case "thanks_received":
    case "thanks_reminder":
      return connection ? `/potwierdz/${connection}` : "/rozmowy";
    case "suggestion_new":
      return "/ogloszenia?widok=okolica";
    case "event_reminder":
    case "event_waitlist_promoted":
    case "event_invitation":
      return event ? `/wydarzenia/${event}` : "/wydarzenia";
    case "support_contact_reminder":
      return "/organizacja/kontakty";
  }
}

const ICONS: Record<NotificationKind, LucideIcon> = {
  suggestion_new: HandHeart,
  connection_offered: HandHeart,
  connection_accepted: CircleCheck,
  connection_declined: MessageCircle,
  connection_cancelled: MessageCircle,
  message_new: MessageCircle,
  meeting_reminder: Bell,
  confirm_prompt: CircleCheck,
  thanks_received: Heart,
  thanks_reminder: Heart,
  event_reminder: CalendarDays,
  event_waitlist_promoted: CalendarDays,
  event_invitation: CalendarDays,
  support_contact_reminder: PhoneCall,
};

/** Time is read after mount only (Cache Components): „dziś” / „jutro” in reminders. */
function useNow() {
  const [now, setNow] = useState<Date | undefined>(undefined);
  useEffect(() => {
    const t = window.setTimeout(() => setNow(new Date()), 0);
    return () => window.clearTimeout(t);
  }, []);
  return now;
}

/**
 * „Nowe dla Ciebie” on the home page (request C3): unread notifications as links, each
 * marked read when opened or with „Przeczytane”. Renders nothing when there's nothing new,
 * so the home stays calm.
 */
export function NotificationsPanel({ className }: { className?: string }) {
  const { unread, mutate } = useNotifications();
  const now = useNow();
  const [status, setStatus] = useState("");
  // The item (and its focused button) disappears when marked read: keep keyboard users in place.
  const listRef = useRef<HTMLUListElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const focusAfter = useRef<number | "done" | null>(null);

  useEffect(() => {
    const target = focusAfter.current;
    if (target === null) return;
    if (target === "done") {
      // Wait for „Wszystko przeczytane.” to render (status is set after the list empties).
      if (!doneRef.current) return;
      focusAfter.current = null;
      return doneRef.current.focus();
    }
    focusAfter.current = null;
    const links = listRef.current?.querySelectorAll<HTMLAnchorElement>("a");
    (links?.[Math.min(target, links.length - 1)] ?? headingRef.current)?.focus();
  }, [unread.length, status]);

  /** `index`: the item's place, to focus the next one (not for links: they navigate away). */
  async function markRead(ids: string[], index?: number) {
    const all = ids.length === unread.length;
    // Set before the update: the list re-renders as soon as the cache changes.
    if (index !== undefined) focusAfter.current = all ? "done" : index;
    try {
      await mutate(
        async (cur) => {
          await markNotificationsRead(ids);
          const at = new Date().toISOString();
          return (cur ?? []).map((n) => (ids.includes(n.id) ? { ...n, readAt: at } : n));
        },
        { revalidate: false },
      );
      if (all) setStatus(pl.home.allRead);
    } catch {
      // Not important enough to interrupt: the item stays and can be tried again.
      focusAfter.current = null;
    }
  }

  if (unread.length === 0) {
    return status ? (
      <p
        ref={doneRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className={cn("font-bold outline-none", className)}
      >
        {status}
      </p>
    ) : null;
  }
  return (
    <NotificationsList
      items={unread}
      now={now}
      onRead={(ids, index) => void markRead(ids, index)}
      listRef={listRef}
      headingRef={headingRef}
      className={className}
    />
  );
}

/**
 * The list itself, without data fetching: used by `NotificationsPanel` and, with fixture
 * notifications, by /design-system.
 */
export function NotificationsList({
  items,
  now,
  onRead,
  listRef,
  headingRef,
  className,
}: {
  items: Notification[];
  now?: Date;
  /** `index` = the item's place (focus moves to the next one); omitted when a link navigates. */
  onRead: (ids: string[], index?: number) => void;
  listRef?: React.Ref<HTMLUListElement>;
  headingRef?: React.Ref<HTMLHeadingElement>;
  className?: string;
}) {
  return (
    <Card as="section" aria-labelledby="notifications-title" className={className}>
      <h2
        id="notifications-title"
        ref={headingRef}
        tabIndex={-1}
        className="flex items-center gap-2 text-2xl font-bold outline-none"
      >
        <Bell aria-hidden className="icon shrink-0 text-(--warm) max-sm:in-data-[font=3]:hidden" />
        {pl.home.notificationsTitle}
      </h2>
      <ul ref={listRef} className="flex flex-col gap-2">
        {items.map((n, i) => {
          const Icon = ICONS[n.kind];
          const text = pl.notifications[n.kind](n.params, now);
          return (
            <li
              key={n.id}
              className="flex min-w-0 flex-wrap items-center gap-2 border-b border-border pb-2 last:border-0 last:pb-0"
            >
              <Link
                href={notificationHref(n)}
                onClick={() => onRead([n.id])}
                className="flex min-h-(--tap) min-w-0 flex-[1_1_14em] items-center gap-3 rounded-(--radius) py-1 font-bold text-foreground underline decoration-(--warm) decoration-2 underline-offset-4"
              >
                <Icon
                  aria-hidden
                  className="icon shrink-0 text-primary max-sm:in-data-[font=3]:hidden"
                />
                <span className="min-w-0">{text}</span>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRead([n.id], i)}
                aria-label={pl.home.markReadFor(text)}
              >
                <Check aria-hidden />
                {pl.home.markRead}
              </Button>
            </li>
          );
        })}
      </ul>
      {items.length > 1 ? (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() =>
            onRead(
              items.map((n) => n.id),
              0,
            )
          }
        >
          {pl.home.markAllRead}
        </Button>
      ) : null}
    </Card>
  );
}

/**
 * The notifications bell, top right of every page header (same place on every screen,
 * WCAG 3.2.6). Shows the unread count as a number; the list opens only when asked, in a
 * modal dialog: a bottom sheet on phones, a panel under the bell on wider screens. Focus
 * goes to the list heading, Tab stays inside, Esc / „Zamknij” / a tap outside close it and
 * focus returns to the bell. Inside is the same `NotificationsPanel` as before.
 */
export function NotificationsBell({ className }: { className?: string }) {
  const { me } = useMe();
  const { unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const count = unread.length;

  // A tap on the backdrop (outside the panel) closes it; Esc is handled by <dialog> itself.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onBackdrop = (e: MouseEvent) => {
      if (e.target === d) d.close();
    };
    // Tab and Shift+Tab wrap inside the open dialog (it never hands focus to the page or
    // the browser bar while modal).
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !d.open) return;
      const items = [
        ...d.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex='0']"),
      ].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (active === first || !d.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !d.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    d.addEventListener("click", onBackdrop);
    d.addEventListener("keydown", onKey);
    return () => {
      d.removeEventListener("click", onBackdrop);
      d.removeEventListener("keydown", onKey);
    };
  }, [me]);

  useEffect(() => {
    if (!open) return;
    const d = dialogRef.current;
    (
      d?.querySelector<HTMLElement>("#notifications-title") ??
      d?.querySelector<HTMLElement>("[data-close]")
    )?.focus();
  }, [open]);

  if (!me) return null;

  function show() {
    const d = dialogRef.current;
    const b = buttonRef.current;
    if (!d || !b) return;
    const r = b.getBoundingClientRect();
    d.style.setProperty("--bell-top", `${Math.round(r.bottom + 8)}px`);
    d.style.setProperty(
      "--bell-right",
      `${Math.max(8, Math.round(window.innerWidth - r.right))}px`,
    );
    d.showModal();
    setOpen(true);
  }

  return (
    <div className={cn("relative", className)}>
      <Button
        ref={buttonRef}
        variant="ghost"
        size="sm"
        aria-expanded={open}
        aria-controls={dialogId}
        aria-haspopup="dialog"
        aria-label={pl.nav.notificationsName(count)}
        onClick={show}
        className="flex-wrap px-2.5 max-sm:in-data-[font=3]:text-xs"
      >
        <Bell aria-hidden />
        {/* Prosty: never icon-only (§12.2). */}
        <span aria-hidden className="hidden in-data-[preset=prosty]:inline">
          {pl.nav.notifications}
        </span>
        {count ? (
          <span
            aria-hidden
            className="flex min-w-[1.5em] items-center justify-center rounded-full bg-(--warm) px-1 text-xs leading-snug font-bold text-(--on-warm)"
          >
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
      </Button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-label={pl.nav.notifications}
        onClose={() => {
          setOpen(false);
          buttonRef.current?.focus();
        }}
        className={cn(
          "fixed m-0 max-w-none border-(length:--rule-width) border-(--rule-strong) bg-(--surface) p-0 text-foreground backdrop:bg-(--overlay)",
          // Phone: a sheet from the bottom, above the bottom nav (it is in the top layer).
          "inset-x-0 top-auto bottom-0 max-h-[85dvh] w-full border-x-0 border-b-0",
          // Wider: a panel under the bell.
          "sm:top-(--bell-top) sm:right-(--bell-right) sm:bottom-auto sm:left-auto sm:max-h-[70vh] sm:w-[24rem] sm:border-x sm:border-b sm:shadow-(--shadow-sheet)",
        )}
      >
        <div className="flex max-h-[inherit] flex-col overflow-auto px-4 pb-4">
          <div className="flex justify-end pt-3">
            <Button
              variant="ghost"
              size="sm"
              data-close=""
              onClick={() => dialogRef.current?.close()}
            >
              <X aria-hidden />
              {pl.nav.notificationsClose}
            </Button>
          </div>
          {open ? (
            count ? (
              <NotificationsPanel className="border-t-0 pt-0" />
            ) : (
              <section aria-labelledby="notifications-title" className="flex flex-col gap-2">
                <h2 id="notifications-title" tabIndex={-1} className="text-2xl outline-none">
                  {pl.home.notificationsTitle}
                </h2>
                <p>{pl.nav.notificationsEmpty}</p>
              </section>
            )
          ) : null}
        </div>
      </dialog>
    </div>
  );
}
