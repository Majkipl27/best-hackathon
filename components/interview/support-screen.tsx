"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Clock, Phone, Siren } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { ReadAloudButton } from "@/components/voice";
import { getSupportResources, requestSupportContact } from "@/lib/api/events";
import { SUPPORT_TOPICS } from "@/lib/contracts";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { SupportTopic } from "@/lib/types";
import { speak, stopSpeaking, useIsSpeaking } from "@/lib/voice";

import { CategoryTiles } from "./category-tiles";
import { genderOf, useMe } from "./hooks";

type Callback =
  | { kind: "ask" }
  | { kind: "sending" }
  | { kind: "promised"; text: string }
  | { kind: "declined" }
  | { kind: "error" };

function readTopic(value: string | null): SupportTopic | undefined {
  return (SUPPORT_TOPICS as readonly string[]).includes(value ?? "")
    ? (value as SupportTopic)
    : undefined;
}

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/**
 * Fixed support screen (§5.2, milestone M3). Everything here is written by us, never by the AI:
 * the warm sentence (read aloud in voice mode), the call-back question with an honest time,
 * „Nie chcesz czekać?” with verified numbers, 112 on top for immediate danger, and
 * „To nie o to chodziło” → plain category tiles. Volunteers never see this.
 */
export function SupportScreen() {
  const params = useSearchParams();
  const topic = readTopic(params.get("temat"));
  const danger = params.get("pilne") === "1";
  const { data: me } = useMe();
  const gender = genderOf(me?.addressForm);
  const warm = pl.support.warmFor(gender);
  const question = pl.support.callbackQuestionFor(gender);
  const speaking = useIsSpeaking();
  const [callback, setCallback] = useState<Callback>({ kind: "ask" });
  const [showTiles, setShowTiles] = useState(false);
  const resources = useSWR(["/api/support/resources", topic], () => getSupportResources(topic));

  // Voice mode: read the fixed sentence and the question once the profile is known.
  const voiceMode = me?.voiceMode ?? false;
  useEffect(() => {
    if (!voiceMode) return;
    void speak(`${danger ? `${pl.support.dangerLead} ` : ""}${warm} ${question}`);
    return () => stopSpeaking();
  }, [voiceMode, danger, warm, question]);

  async function askCallback() {
    if (!topic) return;
    setCallback({ kind: "sending" });
    try {
      const res = await requestSupportContact(topic);
      const text =
        "noOrg" in res
          ? pl.support.callbackNoOrg
          : pl.support.callbackPromise(formatWhen(res.expectedBy, new Date()));
      setCallback({ kind: "promised", text });
      if (voiceMode) void speak(text);
    } catch {
      setCallback({ kind: "error" });
    }
  }

  return (
    <div className="flex flex-col gap-(--gap)">
      {danger ? (
        <section aria-labelledby="danger-title" className="flex flex-col gap-3">
          <p id="danger-title" className="text-xl font-bold">
            {pl.support.dangerLead}
          </p>
          <Button asChild variant="danger" size="lg" className="text-2xl">
            <a href="tel:112">
              <Siren aria-hidden />
              <span>{pl.support.call112}</span>
            </a>
          </Button>
        </section>
      ) : null}

      <Card as="section" aria-labelledby="support-warm" className="bg-(--primary-soft)">
        <p id="support-warm" className="text-2xl leading-snug font-bold">
          {warm}
        </p>
        <ReadAloudButton
          speaking={speaking}
          onClick={() => (speaking ? stopSpeaking() : void speak(`${warm} ${question}`))}
          className="self-start"
        />
      </Card>

      {topic ? (
        <section aria-labelledby="callback-q" className="flex flex-col gap-3">
          <h2 id="callback-q" className="text-2xl font-bold">
            {question}
          </h2>
          {callback.kind === "ask" || callback.kind === "sending" ? (
            <div className="flex flex-wrap gap-3 [&>*]:flex-[1_1_10rem]">
              <Button
                size="lg"
                className="w-auto"
                onClick={() => void askCallback()}
                disabled={callback.kind === "sending"}
                aria-busy={callback.kind === "sending"}
              >
                {callback.kind === "sending" ? pl.support.callbackSending : pl.support.callbackYes}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="w-auto"
                onClick={() => setCallback({ kind: "declined" })}
                disabled={callback.kind === "sending"}
              >
                {pl.support.callbackNo}
              </Button>
            </div>
          ) : (
            <p role="status" className="text-lg font-bold">
              {callback.kind === "promised"
                ? callback.text
                : callback.kind === "declined"
                  ? pl.support.callbackDeclined
                  : pl.support.callbackError}
            </p>
          )}
        </section>
      ) : null}

      <section aria-labelledby="dont-wait" className="flex flex-col gap-3">
        <h2 id="dont-wait" className="text-2xl font-bold">
          {pl.support.dontWait}
        </h2>
        {resources.isLoading ? <LoadingState /> : null}
        {resources.error ? (
          <div role="alert" className="flex flex-col gap-3">
            <p className="font-bold">{pl.support.resourcesError}</p>
            {danger ? null : (
              <Button asChild variant="danger">
                <a href="tel:112">
                  <Phone aria-hidden />
                  <span>{pl.support.call112}</span>
                </a>
              </Button>
            )}
            <Button variant="secondary" onClick={() => void resources.mutate()}>
              {pl.common.retry}
            </Button>
          </div>
        ) : null}
        {resources.data ? (
          <ul className="flex flex-col gap-3">
            {resources.data.map((r) => (
              <Card as="li" key={r.id}>
                <p className="text-xl font-bold">{r.name}</p>
                <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
                  <Clock aria-hidden className="icon" />
                  {r.is247 && !/dob/i.test(r.hoursText) ? (
                    <span className="font-bold">{pl.support.open247}</span>
                  ) : null}
                  <span>{r.hoursText}</span>
                </p>
                <Button asChild size="lg">
                  <a href={telHref(r.phone)} aria-label={pl.support.callTo(r.name, r.phone)}>
                    <Phone aria-hidden />
                    <span>
                      {pl.support.call} {r.phone}
                    </span>
                  </a>
                </Button>
              </Card>
            ))}
          </ul>
        ) : null}
      </section>

      {showTiles ? (
        <CategoryTiles />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-border pt-4">
          <Button variant="link" size="sm" onClick={() => setShowTiles(true)}>
            {pl.support.notThis}
          </Button>
          <Button asChild variant="link" size="sm">
            <Link href="/">{pl.support.homeLink}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
