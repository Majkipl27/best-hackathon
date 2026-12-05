"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Clock, Phone, Siren } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { ReadAloudButton } from "@/components/voice";
import {
  getSupportResources,
  requestSupportContact,
  supportCallbackAvailable,
} from "@/lib/api/events";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import { speak, stopSpeaking, useIsSpeaking } from "@/lib/voice";

import { CategoryTiles } from "./category-tiles";
import { genderOf, useMe, useSupportSignal } from "./hooks";

type Callback =
  | { kind: "ask" }
  | { kind: "sending" }
  | { kind: "promised"; text: string }
  | { kind: "declined" }
  | { kind: "error" };

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/**
 * Fixed support screen (§5.2, milestone M3). Everything here is written by us, never by the AI:
 * the warm sentence (read aloud in voice mode), the call-back question with an honest time
 * (or a plain „we can't arrange a call-back” when no foundation handles the topic),
 * „Nie chcesz czekać?” with verified numbers, 112 on top for immediate danger, and
 * „To nie o to chodziło” → plain category tiles. Volunteers never see this. The topic comes
 * from sessionStorage (rememberSupport), never from the URL.
 */
export function SupportScreen() {
  const signal = useSupportSignal();
  const topic = signal?.topic;
  const danger = signal?.immediateDanger === true;
  const { data: me } = useMe();
  const gender = genderOf(me?.addressForm);
  const warm = pl.support.warmFor(gender);
  const question = pl.support.callbackQuestionFor(gender);
  const speaking = useIsSpeaking();
  const [callback, setCallback] = useState<Callback>({ kind: "ask" });
  const [showTiles, setShowTiles] = useState(false);
  // Wait for the stored topic (client only) so the list is fetched once, for the right topic.
  const resources = useSWR(signal === undefined ? null : ["/api/support/resources", topic], () =>
    getSupportResources(topic),
  );
  // Ask about a call-back only when a partner foundation handles the topic (§5.2/§10).
  const callbackCheck = useSWR(topic ? ["/api/support/callback", topic] : null, () =>
    supportCallbackAvailable(topic!),
  );
  const canCallBack = callbackCheck.data?.available === true;
  const ready = signal !== undefined && (!topic || !callbackCheck.isLoading);
  const readText = canCallBack ? `${warm} ${question}` : warm;

  // Voice mode: read the fixed sentence and the question once the profile is known.
  const voiceMode = me?.voiceMode ?? false;
  useEffect(() => {
    if (!voiceMode || !ready) return;
    void speak(`${danger ? `${pl.support.dangerLead} ` : ""}${readText}`);
    return () => stopSpeaking();
  }, [voiceMode, ready, danger, readText]);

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
          <p
            id="danger-title"
            className="text-xl font-bold [overflow-wrap:break-word] hyphens-auto"
          >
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

      <Card
        as="section"
        aria-labelledby="support-warm"
        className="border-t-0 border-l-[3px] border-(--warm) pt-1 pl-4"
      >
        <p
          id="support-warm"
          className="font-serif text-xl leading-snug [overflow-wrap:break-word] sm:text-2xl"
        >
          {warm}
        </p>
        <ReadAloudButton
          speaking={speaking}
          onClick={() => (speaking ? stopSpeaking() : void speak(readText))}
          className="self-start"
        />
      </Card>

      {topic && canCallBack ? (
        <section aria-labelledby="callback-q" className="flex flex-col gap-3">
          <h2
            id="callback-q"
            className="text-xl font-bold [overflow-wrap:break-word] hyphens-auto sm:text-2xl"
          >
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
        {resources.isLoading || signal === undefined ? <LoadingState /> : null}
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
        {resources.data?.length === 0 ? (
          <Button asChild variant="danger" size="lg">
            <a href="tel:112">
              <Phone aria-hidden />
              <span>{pl.support.call112}</span>
            </a>
          </Button>
        ) : null}
        {resources.data?.length ? (
          <ul className="flex flex-col gap-3">
            {resources.data.map((r) => (
              <Card as="li" key={r.id}>
                <p className="text-xl font-bold">{r.name}</p>
                <p className="flex items-start gap-2 text-muted-foreground">
                  <Clock aria-hidden className="icon mt-0.5" />
                  {r.is247 && !/dob/i.test(r.hoursText) ? (
                    <span className="font-bold">{pl.support.open247}</span>
                  ) : null}
                  <span>{r.hoursText}</span>
                </p>
                <Button asChild size="lg">
                  <a href={telHref(r.phone)}>
                    <Phone aria-hidden />
                    <span>
                      {pl.support.call} <span className="dateline">{r.phone}</span>
                      <span className="sr-only">{pl.support.callToHidden(r.name)}</span>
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
