"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { ReadAloudButton } from "@/components/voice";
import { acceptConnection, declineConnection } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import type { Connection } from "@/lib/types";
import { speak, stopSpeaking, useIsSpeaking } from "@/lib/voice";

import { sentences } from "./spoken";

const spoken = (c: Connection) =>
  sentences([
    pl.connection.offerTitle(c.helperFirstName),
    c.intro,
    pl.connection.acceptQuestion(c.helperFirstName),
  ]);

/**
 * Senior's answer to „Chętnie pomogę” (§5.4): the helper's first message and two big
 * buttons. Optional meeting time. In voice mode the offer is read aloud once.
 */
export function OfferDecision({
  connection: c,
  voiceMode,
  onChange,
}: {
  connection: Connection;
  voiceMode: boolean;
  onChange: (c: Connection) => void;
}) {
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const speaking = useIsSpeaking();
  const readOnce = useRef(false);

  useEffect(() => {
    if (!voiceMode || readOnce.current) return;
    readOnce.current = true;
    void speak(spoken(c));
    return () => stopSpeaking();
  }, [voiceMode, c]);

  async function answer(kind: "accept" | "decline") {
    setBusy(kind);
    setError(null);
    try {
      const scheduledFor = when ? new Date(when).toISOString() : undefined;
      onChange(
        kind === "accept"
          ? await acceptConnection(c.id, scheduledFor)
          : await declineConnection(c.id),
      );
    } catch {
      setError(pl.connection.actionFailed);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card as="section" aria-labelledby={`offer-${c.id}`} className="border-primary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`offer-${c.id}`} className="text-2xl font-bold">
          {pl.connection.offerTitle(c.helperFirstName)}
        </h2>
        <ReadAloudButton
          speaking={speaking}
          onClick={() => (speaking ? stopSpeaking() : void speak(spoken(c)))}
        />
      </div>
      {c.intro ? (
        <figure className="flex flex-col gap-1">
          <figcaption className="text-sm font-bold text-muted-foreground">
            {pl.connection.introFrom(c.helperFirstName)}
          </figcaption>
          <blockquote className="rounded-(--radius) bg-muted p-4 text-lg [overflow-wrap:anywhere]">
            {c.intro}
          </blockquote>
        </figure>
      ) : null}
      <p className="text-xl font-bold">{pl.connection.acceptQuestion(c.helperFirstName)}</p>
      <p className="text-muted-foreground">{pl.connection.acceptHint}</p>
      <details>
        <summary className="min-h-(--tap) cursor-pointer content-center font-bold text-primary">
          {pl.connection.schedule}
        </summary>
        <TextField
          id={`when-${c.id}`}
          type="datetime-local"
          label={pl.connection.scheduleLabel}
          hint={pl.connection.scheduleHint}
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className="mt-2"
        />
      </details>
      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          disabled={busy !== null}
          pending={busy === "accept"}
          onClick={() => void answer("accept")}
        >
          <Check aria-hidden />
          <span>{pl.connection.accept}</span>
        </Button>
        <Button
          size="lg"
          variant="secondary"
          disabled={busy !== null}
          pending={busy === "decline"}
          onClick={() => void answer("decline")}
        >
          <X aria-hidden />
          <span>{pl.connection.decline}</span>
        </Button>
      </div>
      <StatusMessage className="text-(--danger)">{error}</StatusMessage>
    </Card>
  );
}
