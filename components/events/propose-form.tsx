"use client";

import { useState } from "react";
import useSWR from "swr";
import { GraduationCap, Hourglass, Send } from "lucide-react";
import { ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { StatusBadge, type StatusTone } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { getMyProposals, proposeEvent } from "@/lib/api/events";
import { formatDay } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { EventProposal } from "@/lib/types";

import { errorText, isSignedOut } from "./errors";
import { SignInLink } from "./events-list";
import { VoiceTextAreaField as VoiceTextField } from "@/components/voice-field";

const t = pl.events;

const TONE: Record<EventProposal["status"], StatusTone> = {
  new: "waiting",
  accepted: "done",
  declined: "off",
};

function MyProposals() {
  const { data, error, isLoading, mutate } = useSWR("/api/event-proposals/mine", getMyProposals);
  if (isLoading) return <LoadingState />;
  if (error) return isSignedOut(error) ? null : <ErrorState onRetry={() => mutate()} />;
  if (!data || data.length === 0) return null;
  return (
    <section aria-labelledby="my-proposals" className="flex flex-col gap-3">
      <h2 id="my-proposals" className="text-2xl font-bold">
        {t.myProposals}
      </h2>
      <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
        {data.map((p) => (
          <li
            key={p.id}
            className="flex flex-col gap-2 border-b-(length:--line) border-(--color-outline-variant) py-4"
          >
            <p className="break-words whitespace-pre-line">{p.text}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <StatusBadge tone={TONE[p.status]} icon={p.status === "new" ? Hourglass : undefined}>
                {t.proposalStatus[p.status]}
              </StatusBadge>
              {p.canLead ? (
                <StatusBadge tone="active" icon={GraduationCap}>
                  {t.seniorsTeach}
                </StatusBadge>
              ) : null}
              <span>{formatDay(p.createdAt)}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** „Zaproponuj wydarzenie” (§5.6): voice or text, „Mogę je poprowadzić” → „Seniorzy uczą”. */
export function ProposeForm() {
  const [text, setText] = useState("");
  const [canLead, setCanLead] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const { mutate } = useSWR("/api/event-proposals/mine", getMyProposals);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) {
      setFieldError(t.proposeEmpty);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await proposeEvent({ text: text.trim(), canLead });
      setSent(true);
      setText("");
      setCanLead(false);
      void mutate();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (error && isSignedOut(error)) return <SignInLink />;

  return (
    <>
      {sent ? (
        <div className="flex flex-col items-start gap-3 rounded-(--radius) border-2 border-border bg-(--color-success-container) p-5">
          <StatusMessage>{t.proposeSent}</StatusMessage>
          <Button variant="secondary" onClick={() => setSent(false)}>
            {t.proposeAnother}
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <VoiceTextField
            id="proposal"
            label={t.proposeLabel}
            hint={t.proposeHint}
            error={fieldError}
            value={text}
            onChange={(v) => {
              setText(v);
              if (v.trim()) setFieldError(null);
            }}
          />
          <Switch
            id="can-lead"
            label={t.proposeCanLead}
            hint={t.proposeCanLeadHint}
            checked={canLead}
            onChange={setCanLead}
          />
          {error ? (
            <p role="alert" className="font-bold text-(--danger)">
              {errorText(error, {})}
            </p>
          ) : null}
          <Button type="submit" size="lg" pending={busy}>
            <Send aria-hidden />
            {t.proposeSend}
          </Button>
        </form>
      )}
      <MyProposals />
    </>
  );
}
