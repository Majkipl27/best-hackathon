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
} from "lucide-react";

import { Card } from "@/components/app-chrome";
import { Button } from "@/components/ui/button";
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
                className="flex min-h-(--tap) min-w-0 flex-[1_1_14em] items-center gap-3 rounded-(--radius) py-1 font-bold text-foreground underline-offset-4 hover:underline"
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
 * The corner bell (home header): unread count on the button, the list opens only when asked.
 * A disclosure, not a modal: Escape or a click outside closes it and focus returns to the
 * bell. Inside is the same `NotificationsPanel` (mark read, links, „Wszystko przeczytane.”).
 */
export function NotificationsBell({ className }: { className?: string }) {
  const { unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetId = useId();
  const count = unread.length;

  useEffect(() => {
    if (!open) return;
    const sheet = sheetRef.current;
    (sheet?.querySelector<HTMLElement>("#notifications-title") ?? sheet)?.focus();
    const close = (refocus: boolean) => {
      setOpen(false);
      if (refocus) buttonRef.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!sheet?.contains(t) && !buttonRef.current?.contains(t)) close(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div className={cn("relative", className)}>
      <Button
        ref={buttonRef}
        variant={open ? "secondary" : "ghost"}
        size="sm"
        aria-expanded={open}
        aria-controls={sheetId}
        onClick={() => setOpen((v) => !v)}
        className="relative px-2"
      >
        <Bell aria-hidden />
        <span className="sr-only in-data-[preset=prosty]:not-sr-only">
          {pl.home.notificationsTitle}
        </span>
        {count ? (
          <span
            aria-hidden
            className="flex min-w-[1.5em] items-center justify-center rounded-full bg-(--warm) px-1 text-xs leading-snug font-bold text-(--on-warm)"
          >
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
        {count ? <span className="sr-only">{pl.nav.unread(count)}</span> : null}
      </Button>
      {open ? (
        <div
          ref={sheetRef}
          id={sheetId}
          tabIndex={-1}
          className="absolute top-full right-0 z-50 mt-2 max-h-[70vh] w-[min(24rem,calc(100vw-2rem))] overflow-auto border-(length:--rule-width) border-(--rule-strong) bg-(--surface) px-4 pb-4 shadow-(--shadow-sheet) outline-none"
        >
          {count ? (
            <NotificationsPanel className="border-t-0" />
          ) : (
            <p className="pt-4 font-bold">{pl.home.allRead}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
