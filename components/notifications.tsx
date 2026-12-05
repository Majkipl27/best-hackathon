"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
import { StatusMessage } from "@/components/states";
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

  async function markRead(ids: string[]) {
    try {
      await mutate(
        async (cur) => {
          await markNotificationsRead(ids);
          const at = new Date().toISOString();
          return (cur ?? []).map((n) => (ids.includes(n.id) ? { ...n, readAt: at } : n));
        },
        { revalidate: false },
      );
      if (ids.length === unread.length) setStatus(pl.home.allRead);
    } catch {
      // Not important enough to interrupt: the item stays and can be tried again.
    }
  }

  if (unread.length === 0) {
    return status ? <StatusMessage className={className}>{status}</StatusMessage> : null;
  }
  return (
    <NotificationsList
      items={unread}
      now={now}
      onRead={(ids) => void markRead(ids)}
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
  className,
}: {
  items: Notification[];
  now?: Date;
  onRead: (ids: string[]) => void;
  className?: string;
}) {
  return (
    <Card as="section" aria-labelledby="notifications-title" className={className}>
      <h2 id="notifications-title" className="flex items-center gap-2 text-2xl font-bold">
        <Bell aria-hidden className="icon shrink-0 text-(--warm) max-sm:in-data-[font=3]:hidden" />
        {pl.home.notificationsTitle}
      </h2>
      <ul className="flex flex-col gap-2">
        {items.map((n) => {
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
                onClick={() => onRead([n.id])}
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
          onClick={() => onRead(items.map((n) => n.id))}
        >
          {pl.home.markAllRead}
        </Button>
      ) : null}
    </Card>
  );
}
