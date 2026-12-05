"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { LoadingState, StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/field";
import { draftIntro } from "@/lib/api/ai";
import { ApiClientError } from "@/lib/api/client";
import { offerHelp } from "@/lib/api/matching";
import { appendText, MicButton } from "@/components/voice";
import { pl } from "@/lib/copy/pl";

/**
 * „Chętnie pomogę” (§5.4): an AI-drafted first message the volunteer can change,
 * then „Wyślij”. Without AI the draft is a fixed friendly sentence.
 */
export function OfferForm({ announcementId }: { announcementId: string }) {
  const router = useRouter();
  const [intro, setIntro] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    draftIntro(announcementId)
      .then((d) => alive && setIntro(d.intro || pl.suggestion.introFallback))
      .catch(() => alive && setIntro(pl.suggestion.introFallback));
    return () => {
      alive = false;
    };
  }, [announcementId]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!intro?.trim()) {
      setError(pl.suggestion.introRequired);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const c = await offerHelp(announcementId, intro.trim());
      router.push(`/rozmowy/${c.id}?wyslano=1`);
    } catch (err) {
      setError(
        err instanceof ApiClientError && (err.code === "not_open" || err.status === 404)
          ? pl.suggestion.notOpen
          : pl.connection.actionFailed,
      );
      setSending(false);
    }
  }

  return (
    <Card as="section" aria-labelledby="offer-heading">
      <h2 id="offer-heading" className="text-2xl font-bold">
        {pl.suggestion.offerTitle}
      </h2>
      {intro === null ? (
        <LoadingState label={pl.suggestion.drafting} variant="message" />
      ) : (
        <form onSubmit={(e) => void send(e)} className="flex flex-col gap-4" noValidate>
          <TextAreaField
            id="intro"
            label={pl.suggestion.introTitle}
            hint={pl.suggestion.introHint}
            value={intro}
            rows={4}
            maxLength={1000}
            onChange={(e) => setIntro(e.target.value)}
            error={error === pl.suggestion.introRequired ? error : undefined}
            voice={
              <MicButton
                label={pl.suggestion.introTitle}
                variant="secondary"
                onText={(t) => setIntro((cur) => appendText(cur ?? "", t))}
              />
            }
          />
          <Button type="submit" size="lg" disabled={sending}>
            <Send aria-hidden />
            <span>{sending ? pl.chat.sending : pl.suggestion.sendOffer}</span>
          </Button>
          <StatusMessage className="text-(--danger)">
            {error && error !== pl.suggestion.introRequired ? error : null}
          </StatusMessage>
        </form>
      )}
    </Card>
  );
}
