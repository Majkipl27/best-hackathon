"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";

import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/field";
import {
  appendText,
  MicButton,
  MuteButton,
  ReadAloud,
  ReadAloudButton,
  RepeatButton,
  speechErrorText,
  VoiceControls,
} from "@/components/voice";
import { track } from "@/lib/analytics";
import { interview } from "@/lib/api/ai";
import { ApiClientError } from "@/lib/api/client";
import { pl } from "@/lib/copy/pl";
import type { InterviewResult } from "@/lib/types";
import { speak, stopSpeaking, useIsSpeaking, useSpeechInput } from "@/lib/voice";

import { addressStyle } from "@/lib/ai/address";

import { CategoryTiles } from "./category-tiles";
import { CheckNote, checkNoteText } from "./check-note";
import { markFlowStart, rememberSupport, SUPPORT_PATH, useMe } from "./hooks";
import { InterviewResults } from "./interview-results";

/** Latency guard (§8): after this the senior can pick a category instead of waiting. */
const SLOW_MS = 8_000;

type Done = Extract<InterviewResult, { status: "done" }>;
type Phase =
  | { kind: "intro" }
  | { kind: "asking"; question: string; n: number }
  | { kind: "thinking"; question: string | null; n: number }
  | { kind: "done"; result: Done }
  | { kind: "closed" }
  | { kind: "error"; retry: () => void };

/**
 * „Porozmawiajmy” (§5.2, §12.4). One question at a time in big text; in voice mode it is
 * read aloud and the big „Mów” / „Powtórz” / „Wycisz” trio is shown. The transcript always
 * lands in an editable text box; typing always works. „Wystarczy” ends at any time.
 * A serious topic sends the senior to the fixed support screen, nothing else.
 */
export function InterviewScreen() {
  const router = useRouter();
  const { data: me } = useMe();
  const voiceMode = me?.voiceMode ?? false;
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [answer, setAnswer] = useState("");
  const [muted, setMuted] = useState(false);
  const [slow, setSlow] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const sessionId = useRef<string | undefined>(undefined);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const speaking = useIsSpeaking();
  const mic = useSpeechInput({ onFinal: (t) => setAnswer((a) => appendText(a, t)) });

  const thinking = phase.kind === "thinking";
  useEffect(() => {
    if (!thinking) return;
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, [thinking]);

  useEffect(() => () => stopSpeaking(), []);

  // Focus follows the conversation once React has rendered it (a rAF could run too early).
  const askingQuestion = phase.kind === "asking" ? phase.question : null;
  useEffect(() => {
    if (askingQuestion) questionRef.current?.focus();
  }, [askingQuestion]);
  const showingResults = phase.kind === "done";
  useEffect(() => {
    if (showingResults) document.getElementById("results-title")?.focus();
  }, [showingResults]);

  function repeatQuestion(question: string) {
    track("voice_used", { action: "repeat", screen: "/rozmowa" });
    void speak(question);
  }

  function toggleMute() {
    if (!muted) {
      stopSpeaking();
      track("voice_used", { action: "mute", screen: "/rozmowa" });
    }
    setMuted(!muted);
  }

  function read(text: string) {
    if (voiceMode && !muted) void speak(text);
  }

  function onResult(result: InterviewResult, n: number, stopped: boolean) {
    if (result.status === "support") {
      track("interview_completed", { outcome: "support", questions: n });
      stopSpeaking();
      rememberSupport({ topic: result.topic, immediateDanger: result.immediateDanger });
      router.replace(SUPPORT_PATH);
      return;
    }
    if (result.status === "continue") {
      setAnswer("");
      setAnswerError(null);
      setPhase({ kind: "asking", question: result.question, n: n + 1 });
      read(result.question);
      return;
    }
    track("interview_completed", { outcome: stopped ? "stopped" : "done", questions: n });
    setPhase({ kind: "done", result });
    const form = result.addressForm ?? me?.addressForm;
    read(
      (result.announcements.length
        ? [
            `${pl.interview.resultsTitleFor(addressStyle(form))}.`,
            pl.interview.resultsRead(result.announcements.length),
            checkNoteText(form),
            ...result.announcements.map((a) => `${a.title}.`),
            pl.interview.resultsReadNext,
          ]
        : [pl.interview.nothingFound]
      ).join(" "),
    );
  }

  /**
   * One turn. `finishAfter` = „Wystarczy” with a typed answer: send the answer first (it may
   * still hit the safety check), then ask for the suggestions right away.
   */
  async function send(
    body: { answer?: string },
    question: string | null,
    n: number,
    finishAfter = false,
  ) {
    stopSpeaking();
    mic.stop();
    setSlow(false);
    setPhase({ kind: "thinking", question, n });
    let pending = body;
    try {
      let res = await interview({ sessionId: sessionId.current, ...pending });
      sessionId.current = res.sessionId;
      if (finishAfter && pending.answer && res.result.status === "continue") {
        pending = {};
        res = await interview({ sessionId: sessionId.current });
      }
      onResult(res.result, n, finishAfter);
    } catch (err) {
      // Closed after a serious topic, or gone (e.g. demo reset): offer a fresh conversation.
      if (
        err instanceof ApiClientError &&
        (err.code === "session_closed" || (err.code === "not_found" && sessionId.current))
      ) {
        setPhase({ kind: "closed" });
      } else {
        const retryBody = pending;
        setPhase({ kind: "error", retry: () => void send(retryBody, question, n, finishAfter) });
      }
    }
  }

  function restart() {
    sessionId.current = undefined;
    setAnswer("");
    setPhase({ kind: "intro" });
  }

  if (phase.kind === "intro" || phase.kind === "closed") {
    return (
      <div className="flex flex-col gap-(--gap)">
        <p className="text-xl">
          {phase.kind === "closed" ? pl.interview.closed : pl.interview.intro}
        </p>
        {voiceMode ? <p className="text-muted-foreground">{pl.interview.startHint}</p> : null}
        <CheckNote addressForm={me?.addressForm} />
        <ReadAloud
          className="self-start"
          text={[
            phase.kind === "closed" ? pl.interview.closed : pl.interview.intro,
            checkNoteText(me?.addressForm),
          ].join(" ")}
        />
        <Button
          size="lg"
          onClick={() => {
            sessionId.current = undefined;
            markFlowStart();
            void send({}, null, 0);
          }}
        >
          <MessageCircle aria-hidden />
          <span>{phase.kind === "closed" ? pl.interview.restart : pl.interview.start}</span>
        </Button>
      </div>
    );
  }

  if (phase.kind === "done") {
    return (
      <InterviewResults
        result={phase.result}
        addressForm={phase.result.addressForm ?? me?.addressForm ?? null}
        onRestart={restart}
      />
    );
  }

  if (phase.kind === "error") return <ErrorState onRetry={phase.retry} />;

  if (phase.kind === "thinking") {
    return (
      <div className="flex flex-col gap-(--gap)">
        {phase.question ? <p className="text-xl text-muted-foreground">{phase.question}</p> : null}
        <LoadingState label={pl.interview.thinking} variant="message" />
        {slow ? (
          <>
            <p role="status" className="text-lg">
              {pl.interview.slow}
            </p>
            <CategoryTiles title={pl.interview.tilesTitle} />
          </>
        ) : null}
      </div>
    );
  }

  // asking
  const shown = mic.listening ? appendText(answer, mic.transcript) : answer;
  // Never a disabled „Wyślij”: keyboard users couldn't reach it to learn why (WCAG 3.3.1).
  const canSend = answer.trim().length > 0 && !mic.listening;
  return (
    <form
      className="flex flex-col gap-(--gap)"
      onSubmit={(e) => {
        e.preventDefault();
        if (mic.listening) return;
        if (!canSend) {
          setAnswerError(pl.interview.answerRequired);
          document.getElementById("interview-answer")?.focus();
          return;
        }
        setAnswerError(null);
        void send({ answer: answer.trim() }, phase.question, phase.n);
      }}
    >
      <section aria-live="polite" className="flex flex-col gap-2">
        <h2
          ref={questionRef}
          tabIndex={-1}
          className="text-2xl leading-snug font-bold [overflow-wrap:break-word] hyphens-auto outline-none in-data-[font=3]:text-2xl sm:text-3xl"
        >
          {phase.question}
        </h2>
      </section>

      {voiceMode ? (
        mic.supported ? (
          <VoiceControls
            listening={mic.listening}
            muted={muted}
            onSpeak={mic.listening ? mic.stop : mic.start}
            onRepeat={() => repeatQuestion(phase.question)}
            onMute={toggleMute}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3 [&>*]:flex-1">
              <RepeatButton onClick={() => repeatQuestion(phase.question)} />
              <MuteButton muted={muted} onClick={toggleMute} />
            </div>
            <p>{pl.voice.notSupported}</p>
          </div>
        )
      ) : (
        <ReadAloudButton
          speaking={speaking}
          onClick={() => (speaking ? stopSpeaking() : void speak(phase.question))}
          className="self-start"
        />
      )}

      {mic.error ? (
        <p role="status" className="font-bold text-(--danger)">
          {speechErrorText(mic.error)}
        </p>
      ) : null}

      <TextAreaField
        id="interview-answer"
        label={pl.interview.answerLabel}
        hint={pl.voice.transcriptHint}
        value={shown}
        readOnly={mic.listening}
        rows={4}
        maxLength={4000}
        onChange={(e) => {
          setAnswer(e.target.value);
          if (answerError) setAnswerError(null);
        }}
        error={answerError ?? undefined}
        voice={
          voiceMode ? null : (
            <MicButton
              variant="secondary"
              label={pl.interview.answerLabel}
              onText={(t) => setAnswer((a) => appendText(a, t))}
            />
          )
        }
      />

      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" aria-disabled={mic.listening || undefined}>
          <Send aria-hidden />
          <span>{pl.interview.send}</span>
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            void send(
              answer.trim() && !mic.listening ? { answer: answer.trim() } : {},
              phase.question,
              phase.n,
              true,
            )
          }
          className="self-stretch"
        >
          {pl.interview.enough}
        </Button>
      </div>
    </form>
  );
}
