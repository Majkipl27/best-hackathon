"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { Bell, X } from "lucide-react";
import { NotificationsPanel } from "@/components/notifications";
import { Button } from "@/components/ui/button";
import { useMe } from "@/components/use-me";
import { useNotifications } from "@/components/use-notifications";
import { pl } from "@/lib/copy/pl";

/**
 * Notifications on demand: a bell at the top right of every screen's header (same place
 * everywhere, WCAG 3.2.6) with the unread count as a number. It opens a dialog — a sheet from
 * the bottom on phones, a panel under the bell on wide screens — holding the usual list
 * („Przeczytane”, „Oznacz wszystkie…”, empty state).
 *
 * Native <dialog> + showModal(): it sits in the top layer (never under the bottom nav, 2.4.11),
 * keeps Tab inside, closes on Esc. Focus goes to its heading on open and back to the bell on
 * close. Prosty shows the word „Powiadomienia” next to the bell, never an icon alone.
 */
export function NotificationsBell({ className }: { className?: string }) {
  const { me } = useMe();
  const { unread } = useNotifications();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialogId = useId();
  const headingId = useId();

  useEffect(() => {
    const d = dialogRef.current;
    const bell = bellRef.current;
    if (!d || !bell) return;
    if (open && !d.open) {
      // Wide screens: anchor the panel under the bell. Phones: CSS makes it a bottom sheet.
      if (window.matchMedia("(min-width: 40rem)").matches) {
        const r = bell.getBoundingClientRect();
        d.style.top = `${Math.round(r.bottom + 8)}px`;
        d.style.right = `${Math.max(8, Math.round(window.innerWidth - r.right))}px`;
      } else {
        d.style.top = "";
        d.style.right = "";
      }
      d.showModal();
      headingRef.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  // Signed out and onboarding have no notifications.
  if (!me || !me.onboardingDone || pathname.startsWith("/start")) return null;
  const n = unread.length;

  return (
    <>
      <Button
        ref={bellRef}
        variant="ghost"
        size="sm"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={() => setOpen(true)}
        className={cn("relative shrink-0 gap-1.5", className)}
      >
        <Bell aria-hidden className="in-data-[preset=prosty]:max-sm:in-data-[font=3]:hidden" />
        {/* Name = visible text: „Powiadomienia, 3 nowe”. The word shows in Prosty and on wide
            screens; elsewhere it's for screen readers only. */}
        <span className="sr-only text-[min(1em,5.5vw)] in-data-[preset=prosty]:not-sr-only sm:not-sr-only">
          {pl.nav.bell}
        </span>
        <span className="sr-only">, </span>
        {n ? (
          <span className="flex min-w-[1.6em] items-center justify-center rounded-(--radius) bg-(--warm) px-1 text-sm leading-snug font-bold text-(--on-warm)">
            {n > 99 ? "99+" : n}
          </span>
        ) : null}
        <span className="sr-only">{n ? ` ${pl.nav.bellNew(n)}` : pl.nav.bellNone}</span>
      </Button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-labelledby={headingId}
        onClose={() => {
          setOpen(false);
          bellRef.current?.focus();
        }}
        className={cn(
          "m-0 overflow-hidden border-(length:--line-strong) border-input bg-background p-0 text-foreground",
          "backdrop:bg-(--overlay)",
          // Phone: a sheet from the bottom, almost full height.
          "fixed inset-x-0 top-auto bottom-0 max-h-[88dvh] w-full max-w-none rounded-t-(--radius) border-b-0",
          // Wide: a panel under the bell (top/right set when it opens).
          "sm:bottom-auto sm:left-auto sm:max-h-[min(36rem,80dvh)] sm:w-[26rem] sm:rounded-(--radius) sm:border-b-(length:--line-strong) sm:backdrop:bg-transparent",
        )}
      >
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-center justify-between gap-3 border-b-(length:--line) border-border px-4 py-3">
            <h2
              id={headingId}
              ref={headingRef}
              tabIndex={-1}
              className="flex items-center gap-2 text-2xl font-bold outline-none focus-visible:outline-solid"
            >
              <Bell aria-hidden className="icon shrink-0 max-sm:in-data-[font=3]:hidden" />
              {pl.home.notificationsTitle}
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              <X aria-hidden />
              {pl.nav.bellClose}
            </Button>
          </div>
          <div className="overflow-y-auto px-4 py-4">
            {open ? <NotificationsPanel inDialog onNavigate={() => setOpen(false)} /> : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
