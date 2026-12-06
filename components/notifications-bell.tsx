"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { Bell, X } from "lucide-react";
import { NotificationsPanel } from "@/components/notifications";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/components/use-notifications";
import { useMe } from "@/components/use-me";
import { pl } from "@/lib/copy/pl";

const DIALOG_ID = "notifications-dialog";

/**
 * „Powiadomienia” at the top right of every page header, next to „Pomoc” (WCAG 3.2.6: same
 * place on every screen). The unread count is a number, never colour alone, and is part of the
 * accessible name. In Prosty the word „Powiadomienia” is shown, not just the bell.
 *
 * Opens a modal <dialog>: a sheet from the bottom on phones, a panel under the bell on wide
 * screens. Native showModal() keeps Tab inside, puts it above the bottom nav (2.4.11) and
 * closes on Esc; focus goes to the heading on open and back to the bell on close.
 */
export function NotificationsBell({ className }: { className?: string }) {
  const { me } = useMe();
  const { unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      headingRef.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  if (!me) return null;
  const n = unread.length;

  return (
    <>
      <Button
        ref={bellRef}
        variant="ghost"
        size="sm"
        aria-expanded={open}
        aria-controls={DIALOG_ID}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn("relative shrink-0 px-3", className)}
      >
        <Bell aria-hidden />
        {/* Name from content (WCAG 2.5.3): „Powiadomienia 3 nowe”. Prosty shows the word too,
            not an icon alone (§12.2); elsewhere it is read but not shown. */}
        <span className="sr-only in-data-[preset=prosty]:not-sr-only">{pl.nav.bell}</span>
        {n ? (
          <span className="flex min-w-[1.5em] items-center justify-center rounded-full bg-(--color-action-primary) px-1.5 text-sm leading-normal font-bold text-(--color-on-action-primary)">
            {n > 9 ? "9+" : n}
          </span>
        ) : null}
        <span className="sr-only">{` ${pl.nav.bellCount(n)}`}</span>
      </Button>
      <dialog
        ref={dialogRef}
        id={DIALOG_ID}
        aria-labelledby={`${DIALOG_ID}-title`}
        onKeyDown={(e) => {
          // Keep Tab inside the open dialog (it would otherwise leave for the browser's bar).
          if (e.key !== "Tab") return;
          const items = [
            ...e.currentTarget.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), [tabindex="0"]',
            ),
          ];
          if (items.length === 0) return;
          const first = items[0];
          const last = items[items.length - 1];
          if (
            e.shiftKey &&
            (document.activeElement === first || document.activeElement === headingRef.current)
          ) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }}
        onClose={() => {
          setOpen(false);
          bellRef.current?.focus();
        }}
        className={cn(
          "text-foreground backdrop:bg-(--overlay)",
          // Phone: a sheet from the bottom, up to 85 % of the screen.
          "fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-(--radius-tile) border-2 border-border bg-(--color-surface-container-low) p-0",
          // Wide: a panel under the header's top-right corner.
          "sm:top-4 sm:right-4 sm:bottom-auto sm:left-auto sm:max-h-[min(36rem,85dvh)] sm:w-[26rem] sm:rounded-(--radius)",
        )}
      >
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <h2
              id={`${DIALOG_ID}-title`}
              ref={headingRef}
              tabIndex={-1}
              className="flex items-center gap-2 text-xl font-bold outline-none"
            >
              <Bell aria-hidden className="icon shrink-0" />
              {pl.home.notificationsTitle}
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              <X aria-hidden />
              {pl.common.close}
            </Button>
          </div>
          {open ? (
            <NotificationsPanel bare headingRef={headingRef} emptyText={pl.nav.bellEmpty} />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
