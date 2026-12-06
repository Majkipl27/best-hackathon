"use client";

import Link from "next/link";
import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronRight,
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
export function NotificationsPanel({
  className,
  bare = false,
  headingRef: externalHeading,
  emptyText,
}: {
  className?: string;
  /** Inside the bell's dialog: no card, no own heading (the dialog has one). */
  bare?: boolean;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  /** Shown when nothing is unread (the dialog); the home card renders nothing then. */
  emptyText?: string;
}) {
  const { unread, mutate } = useNotifications();
  const now = useNow();
  const [status, setStatus] = useState("");
  // The item (and its focused button) disappears when marked read: keep keyboard users in place.
  const listRef = useRef<HTMLUListElement>(null);
  const ownHeading = useRef<HTMLHeadingElement>(null);
  const headingRef = externalHeading ?? ownHeading;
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
  }, [unread.length, status, headingRef]);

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
    ) : emptyText ? (
      <p className={className}>{emptyText}</p>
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
      bare={bare}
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
  bare = false,
}: {
  bare?: boolean;
  items: Notification[];
  now?: Date;
  /** `index` = the item's place (focus moves to the next one); omitted when a link navigates. */
  onRead: (ids: string[], index?: number) => void;
  listRef?: React.Ref<HTMLUListElement>;
  headingRef?: React.Ref<HTMLHeadingElement>;
  className?: string;
}) {
  return (
    <Wrapper bare={bare} className={className}>
      {bare ? null : (
        <h2
          id="notifications-title"
          ref={headingRef}
          tabIndex={-1}
          className="flex items-center gap-2 text-xl font-bold outline-none"
        >
          <Bell
            aria-hidden
            className="icon shrink-0 text-(--warm) max-sm:in-data-[font=3]:hidden"
          />
          {pl.home.notificationsTitle}
        </h2>
      )}
      {/* No divider lines between notifications: space separates them, and „Przeczytane” gets
          room of its own beside the link (or under it when the line is too narrow). */}
      <ul ref={listRef} className="flex flex-col gap-4">
        {items.map((n, i) => {
          const Icon = ICONS[n.kind];
          const text = pl.notifications[n.kind](n.params, now);
          return (
            <li
              key={n.id}
              className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1"
            >
              <Link
                href={notificationHref(n)}
                onClick={() => onRead([n.id])}
                className="flex min-h-(--tap) min-w-0 flex-[1_1_12em] items-center gap-3 rounded-(--radius-sm) py-1 font-bold text-foreground underline-offset-4 hover:underline"
              >
                <Icon
                  aria-hidden
                  className="icon shrink-0 text-primary max-sm:in-data-[font=3]:hidden"
                />
                <span className="min-w-0 flex-1">{text}</span>
                {/* A link goes somewhere: trailing arrow, not a button look. */}
                <ChevronRight aria-hidden className="icon shrink-0 text-primary" />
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
          variant="ghost"
          size="sm"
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
    </Wrapper>
  );
}

function Wrapper({
  bare,
  className,
  children,
}: {
  bare: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return bare ? (
    <div className={cn("flex flex-col gap-3", className)}>{children}</div>
  ) : (
    <Card as="section" aria-labelledby="notifications-title" className={className}>
      {children}
    </Card>
  );
}
