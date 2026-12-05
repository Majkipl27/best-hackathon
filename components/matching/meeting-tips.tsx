"use client";

import { useEffect, useRef } from "react";
import { ShieldCheck } from "lucide-react";

import { ReadAloudButton } from "@/components/voice";
import { pl } from "@/lib/copy/pl";
import { speak, stopSpeaking, useIsSpeaking } from "@/lib/voice";

import { sentences } from "./spoken";

const tipsText = () => sentences([pl.connection.tipsTitle, ...pl.connection.tips]);

/**
 * Meeting tips on the meeting screen (§5.7), read aloud in voice mode:
 * once automatically when the screen opens, and any time with „Przeczytaj na głos”.
 */
export function MeetingTips({ voiceMode }: { voiceMode: boolean }) {
  const speaking = useIsSpeaking();
  const readOnce = useRef(false);

  useEffect(() => {
    if (!voiceMode || readOnce.current) return;
    readOnce.current = true;
    void speak(tipsText());
    return () => stopSpeaking();
  }, [voiceMode]);

  return (
    <section
      aria-labelledby="meeting-tips"
      className="flex flex-col gap-3 rounded-(--radius) border-2 border-border bg-(--color-container-accent) p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="meeting-tips" className="flex min-w-0 items-center gap-2 text-xl font-bold">
          <ShieldCheck aria-hidden className="icon shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere] hyphens-auto">
            {pl.connection.tipsTitle}
          </span>
        </h2>
        <ReadAloudButton
          speaking={speaking}
          onClick={() => (speaking ? stopSpeaking() : void speak(tipsText()))}
        />
      </div>
      <ul className="flex list-disc flex-col gap-1 pl-6">
        {pl.connection.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
