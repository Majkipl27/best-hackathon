"use client";

import { useId, useRef, useState } from "react";
import { Bell, X } from "lucide-react";

import { NotificationsPanel } from "@/components/notifications";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useMe } from "@/components/use-me";
import { useNotifications } from "@/components/use-notifications";
import { pl } from "@/lib/copy/pl";
import { usePreset } from "@/lib/preferences/client";

/**
 * Notifications on demand (UI refresh „Lista”): a bell at the top right of every page header,
 * next to „Pomoc / Zgłoś problem” (same place on every screen, WCAG 3.2.6). The unread count is
 * a number on the bell and in its name („Powiadomienia, 3 nowe”, built from the visible text),
 * never colour alone. In Prosty
 * the word „Powiadomienia” is shown, not just the icon.
 *
 * The panel is a native modal <dialog>: a sheet from the bottom on phones, a panel under the
 * bell on wide screens (tokens.css `.lista-sheet`). Opening moves focus to its heading, Tab stays
 * inside, Esc or „Zamknij” closes it and focus returns to the bell. The top layer keeps it above
 * the bottom nav (2.4.11). It holds the unchanged notifications list.
 */
export function NotificationsBell() {
  const { me } = useMe();
  const { unread } = useNotifications();
  const preset = usePreset();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  const panelId = `${id}-panel`;
  const titleId = `${id}-title`;
  if (!me) return null;

  const n = unread.length;
  const prosty = preset === "prosty";

  function openPanel() {
    dialogRef.current?.showModal();
    setOpen(true);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  return (
    <>
      <Button
        ref={bellRef}
        variant="ghost"
        size="sm"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={openPanel}
        className="relative shrink-0 gap-1.5"
      >
        {/* Prosty at A++ on a phone: the word alone, so „Powiadomienia” fits at 320 px. */}
        <Bell aria-hidden className={prosty ? "max-sm:in-data-[font=3]:hidden" : undefined} />
        {/* Name built from what is visible (WCAG 2.5.3): „Powiadomienia, 3 nowe”. The word is
            shown in Prosty, read only by screen readers elsewhere. */}
        <span className={prosty ? undefined : "sr-only"}>{pl.nav.bell}</span>
        {n ? <span className="sr-only">, </span> : null}
        {n ? (
          <span className="flex min-w-[1.5em] items-center justify-center rounded-full bg-primary px-1.5 text-[min(0.8125rem,15px)] leading-[1.5] font-bold text-primary-foreground">
            {n > 9 ? "9+" : n}
          </span>
        ) : null}
        {n ? <span className="sr-only"> {pl.nav.bellNew(n)}</span> : null}
      </Button>
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- tap-outside shortcut only; keyboards close with Esc (native dialog) or „Zamknij” */}
      <dialog
        ref={dialogRef}
        id={panelId}
        aria-labelledby={titleId}
        className="lista-sheet"
        onClose={() => {
          setOpen(false);
          bellRef.current?.focus();
        }}
        onClick={(e) => {
          // A tap on the backdrop (outside the panel) closes it too.
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        <div className="flex max-h-[inherit] flex-col gap-3 overflow-y-auto p-4">
          <div className="flex items-center justify-between gap-3">
            <h2
              id={titleId}
              ref={headingRef}
              tabIndex={-1}
              className="text-xl font-bold outline-none"
            >
              {pl.nav.bell}
            </h2>
            <Button variant="ghost" size="sm" onClick={() => dialogRef.current?.close()}>
              <X aria-hidden />
              {pl.common.close}
            </Button>
          </div>
          {open ? (
            <NotificationsPanel
              showHeading={false}
              empty={<EmptyState title={pl.nav.notificationsEmpty} />}
            />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
