"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { Ban, Flag } from "lucide-react";
import { StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { VoiceTextAreaField } from "@/components/voice-field";
import { block, report } from "@/lib/api/account";
import { pl } from "@/lib/copy/pl";

const t = pl.report;

type Mode = "idle" | "report" | "block" | "reported" | "blocked";

/**
 * „Zgłoś problem” + „Zablokuj tę osobę” for a chat, announcement, profile or event (R5:
 * report/block everywhere). Opens in place, never as a popup (§12.2 Prosty: no popups,
 * nothing auto-dismissing); focus moves into what opened. Reason by typing or speaking.
 *
 *   <ReportActions targetId={other.id} targetName={other.firstName} connectionId={c.id}
 *     onBlocked={() => router.push("/rozmowy")} />
 */
export function ReportActions({
  targetId,
  targetName,
  connectionId,
  eventId,
  canBlock = true,
  onBlocked,
  dryRun = false,
  className,
}: {
  targetId: string;
  /** First name for the block question („Zablokować: Kuba?”). */
  targetName: string;
  connectionId?: string;
  eventId?: string;
  /** false where blocking makes no sense (e.g. reporting an organizer). */
  canBlock?: boolean;
  /** After a successful block, e.g. leave the chat. */
  onBlocked?: () => void;
  /** /design-system: every state works, nothing is sent. */
  dryRun?: boolean;
  className?: string;
}) {
  const [mode, setMode] = useState<Mode>("idle");
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const focusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode === "report") focusRef.current?.querySelector("textarea")?.focus();
    if (mode === "block")
      focusRef.current?.querySelector<HTMLButtonElement>("[data-safe]")?.focus();
  }, [mode]);

  async function run(call: () => Promise<unknown>, done: Mode) {
    setBusy(true);
    setError(null);
    try {
      if (!dryRun) await call();
      setMode(done);
      if (done === "blocked") onBlocked?.();
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  const ids = { targetId, connectionId, eventId };

  return (
    <div className={cn("flex flex-col gap-3", className)} ref={focusRef}>
      {mode === "idle" || mode === "reported" ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMode("report")}>
            <Flag aria-hidden />
            {t.title}
          </Button>
          {canBlock ? (
            <Button variant="ghost" size="sm" onClick={() => setMode("block")}>
              <Ban aria-hidden />
              {t.blockCta}
            </Button>
          ) : null}
        </div>
      ) : null}

      {mode === "report" ? (
        <form
          noValidate
          className="flex flex-col gap-3 rounded-(--radius) border-(length:--line-strong) border-input p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) {
              setFieldError(t.reasonEmpty);
              return;
            }
            void run(() => report({ ...ids, reason: reason.trim() }), "reported");
          }}
        >
          <VoiceTextAreaField
            id={`report-${targetId}`}
            label={t.reasonLabel}
            hint={t.reasonHint}
            error={fieldError}
            value={reason}
            maxLength={1000}
            rows={3}
            onChange={(v) => {
              setReason(v);
              if (v.trim()) setFieldError(null);
            }}
          />
          <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_10em]">
            <Button type="submit" disabled={busy}>
              {busy ? pl.common.loading : t.send}
            </Button>
            <Button variant="secondary" onClick={() => setMode("idle")}>
              {pl.common.cancel}
            </Button>
          </div>
        </form>
      ) : null}

      {mode === "block" ? (
        <div
          role="group"
          aria-labelledby={`block-q-${targetId}`}
          className="flex flex-col gap-3 rounded-(--radius) border-(length:--line-strong) border-(--danger) p-4"
        >
          <p id={`block-q-${targetId}`} className="font-bold">
            {t.blockQuestion(targetName)}
          </p>
          <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_10em]">
            <Button
              variant="danger"
              disabled={busy}
              aria-describedby={`block-q-${targetId}`}
              onClick={() => void run(() => block(ids), "blocked")}
            >
              {t.blockYes}
            </Button>
            <Button
              data-safe
              variant="secondary"
              aria-describedby={`block-q-${targetId}`}
              onClick={() => setMode("idle")}
            >
              {pl.common.cancel}
            </Button>
          </div>
        </div>
      ) : null}

      <StatusMessage>
        {mode === "reported" ? t.sent : mode === "blocked" ? t.blocked : null}
      </StatusMessage>
      {error ? (
        <p role="alert" className="font-bold text-(--danger)">
          {error}
        </p>
      ) : null}
    </div>
  );
}
