"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Check, Heart, History, TriangleExclamationPoint } from "lucide-react";
import { PageHeader } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { RadioChoice } from "@/components/ui/choice";
import { ReadAloudButton } from "@/components/voice";
import { getMe } from "@/lib/api/account";
import { ApiClientError } from "@/lib/api/client";
import { confirmHelp, sendThanks } from "@/lib/api/events";
import { getConnection } from "@/lib/api/matching";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { Connection } from "@/lib/types";
import { speak, stopSpeaking, useIsSpeaking } from "@/lib/voice";

import { errorText, isSignedOut } from "./errors";
import { SignInLink } from "./events-list";
import { useNow } from "./use-now";
import { VoiceTextAreaField as VoiceTextField } from "@/components/voice-field";

const t = pl.afterHelp;
const DURATIONS = [30, 60, 120, 180] as const;

type Step = "question" | "duration" | "problem";

function Quote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className="border-l-4 border-(--warm) pl-4 text-lg break-words whitespace-pre-line">
      {children}
    </blockquote>
  );
}

/** „Czy pomoc się odbyła?” → Tak (+ time for the helper) / „Coś poszło nie tak” (+ note). */
function ConfirmStep({
  connection,
  isHelper,
  onDone,
}: {
  connection: Connection;
  isHelper: boolean;
  onDone: (c: Connection) => void;
}) {
  const [step, setStep] = useState<Step>("question");
  const stepRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  // The button that was pressed disappears with each step: move focus into the new step.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const root = stepRef.current;
    const target =
      step === "duration"
        ? root?.querySelector<HTMLElement>("input[type=radio]")
        : step === "problem"
          ? root?.querySelector<HTMLElement>("textarea")
          : root?.querySelector<HTMLElement>("button");
    target?.focus();
  }, [step]);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const speaking = useIsSpeaking();

  async function send(input: Parameters<typeof confirmHelp>[1]) {
    setBusy(true);
    setError(null);
    try {
      onDone(await confirmHelp(connection.id, input));
    } catch (err) {
      setError(errorText(err, t.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="confirm-q" className="flex flex-col gap-5" ref={stepRef}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="confirm-q" tabIndex={-1} data-focus className="text-2xl font-bold">
          {t.question}
        </h2>
        <ReadAloudButton
          speaking={speaking}
          onClick={() => (speaking ? stopSpeaking() : void speak(t.question))}
        />
      </div>

      {step === "question" ? (
        <div className="flex flex-col gap-3">
          <Button
            size="lg"
            disabled={busy}
            onClick={() => (isHelper ? setStep("duration") : void send({ outcome: "ok" }))}
          >
            <Check aria-hidden />
            {t.yes}
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={() => setStep("problem")}>
            <TriangleExclamationPoint aria-hidden />
            {t.problem}
          </Button>
        </div>
      ) : null}

      {step === "duration" ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (minutes) void send({ outcome: "ok", durationMinutes: minutes });
          }}
        >
          <RadioChoice
            name="duration"
            legend={t.durationTitle}
            layout="segmented"
            value={minutes}
            onChange={setMinutes}
            options={DURATIONS.map((m) => ({ value: m, label: t.durations[m] }))}
          />
          <p className="text-muted-foreground">{t.durationHint}</p>
          <div className="flex flex-wrap gap-3 [&>*]:flex-[1_1_10em]">
            <Button type="submit" disabled={busy || !minutes}>
              {t.durationSend}
            </Button>
            <Button variant="ghost" onClick={() => setStep("question")}>
              {pl.common.back}
            </Button>
          </div>
        </form>
      ) : null}

      {step === "problem" ? (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send({ outcome: "problem", note: note.trim() || undefined });
          }}
        >
          <VoiceTextField id="problem-note" label={t.problemNote} value={note} onChange={setNote} />
          <div className="flex flex-wrap gap-3 [&>*]:flex-[1_1_10em]">
            <Button type="submit" variant="danger" disabled={busy}>
              {t.problemSend}
            </Button>
            <Button variant="ghost" onClick={() => setStep("question")}>
              {pl.common.back}
            </Button>
          </div>
        </form>
      ) : null}

      {busy ? <p className="text-muted-foreground">{pl.common.loading}</p> : null}
      {error ? (
        <p role="alert" className="font-bold text-(--danger)">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** „Dziękuję” from the senior: one tap, words optional (typed or spoken). */
function ThanksStep({
  connection,
  onDone,
}: {
  connection: Connection;
  onDone: (c: Connection) => void;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      onDone(await sendThanks(connection.id, message.trim() || undefined));
    } catch (err) {
      setError(errorText(err, t.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="thanks-title"
      className="flex flex-col gap-4 rounded-(--radius) border-2 border-border bg-(--color-container-accent) p-5"
    >
      <h2 id="thanks-title" className="text-2xl font-bold break-words hyphens-auto">
        <Heart aria-hidden className="icon mr-2 inline align-[-0.15em] text-(--warm)" />
        {t.thanksTitle}
      </h2>
      <p>{t.thanksHint(connection.helperFirstName)}</p>
      <VoiceTextField
        id="thanks-message"
        label={t.thanksMessageLabel}
        value={message}
        onChange={setMessage}
        rows={3}
      />
      <Button variant="warm" size="lg" disabled={busy} onClick={() => void send()}>
        <Heart aria-hidden />
        {busy ? pl.common.loading : t.thanksCta}
      </Button>
      {error ? (
        <p role="alert" className="font-bold text-(--danger)">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** After the help (§5.5): both confirm, the senior can say „Dziękuję”, history fills up. */
export function AfterHelp({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const now = useNow();
  const [justThanked, setJustThanked] = useState(false);
  const [changing, setChanging] = useState(false);
  // After an answer the pressed button is gone: focus the new message (WCAG 2.4.3).
  const [focusTick, setFocusTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focusTick) return;
    const id = requestAnimationFrame(() => {
      const root = bodyRef.current;
      (
        root?.querySelector<HTMLElement>('[data-focus="first"]') ??
        root?.querySelector<HTMLElement>("[data-focus]")
      )?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [focusTick]);
  const {
    data: c,
    error,
    isLoading,
    mutate,
  } = useSWR(["/api/connections", id], () => getConnection(id));
  const { data: me, error: meError } = useSWR("/api/me", getMe);

  const header = <PageHeader title={t.title} back />;
  if (error || meError) {
    const err = error ?? meError;
    if (isSignedOut(err))
      return <EmptyState title={pl.events.signInFirst} action={<SignInLink />} />;
    if (err instanceof ApiClientError && err.status === 404) {
      return (
        <>
          {header}
          <EmptyState title={t.notArranged} />
        </>
      );
    }
    return <ErrorState onRetry={() => mutate()} />;
  }
  if (isLoading || !c || !me) return <LoadingState variant="detail" />;

  const isHelper = c.helperId === me.id;
  const other = isHelper ? c.seniorFirstName : c.helperFirstName;
  const update = (next: Connection) => {
    setChanging(false);
    void mutate(next, { revalidate: false });
    setFocusTick((n) => n + 1);
  };
  const change = () => {
    setChanging(true);
    setFocusTick((n) => n + 1);
  };

  let body: React.ReactNode;
  if (c.status === "offered" || c.status === "declined" || c.status === "cancelled") {
    body = <EmptyState title={t.notArranged} />;
  } else if (c.status === "problem" && !changing) {
    body = (
      <div className="flex flex-col items-start gap-3">
        <p role="status" tabIndex={-1} data-focus>
          {t.problemSaved}
        </p>
        <Button variant="ghost" size="sm" onClick={change}>
          {t.changeAnswer}
        </Button>
      </div>
    );
  } else if (c.status === "done") {
    body = (
      <div className="flex flex-col gap-5">
        <p
          role="status"
          tabIndex={-1}
          data-focus
          className="flex items-center gap-2 text-lg font-bold"
        >
          <Check aria-hidden className="icon text-(--success)" />
          {isHelper ? t.doneHelper : t.doneSenior}
        </p>
        {isHelper && c.thanks ? (
          <section className="flex flex-col gap-2 rounded-(--radius) border-2 border-border bg-(--color-container-accent) p-5">
            <p className="flex items-center gap-2 font-bold">
              <Heart aria-hidden className="icon text-(--warm)" />
              {t.thanksForYou(c.seniorFirstName)}
            </p>
            <Quote>{c.thanks.message || t.thanksNoWords}</Quote>
          </section>
        ) : null}
        {!isHelper && !c.thanks ? (
          <ThanksStep
            connection={c}
            onDone={(n) => {
              setJustThanked(true);
              update(n);
            }}
          />
        ) : null}
        {!isHelper && c.thanks ? (
          <section className="flex flex-col gap-2">
            <p
              role="status"
              tabIndex={-1}
              data-focus={justThanked ? "first" : undefined}
              className="font-bold"
            >
              {justThanked ? t.thanksSent : null}
            </p>
            <p className="font-bold">{t.thanksYouSent}</p>
            <Quote>{c.thanks.message || t.thanksNoWords}</Quote>
          </section>
        ) : null}
        {isHelper ? (
          <Button asChild variant="secondary" className="self-start">
            <Link href="/historia">
              <History aria-hidden />
              {t.historyLink}
            </Link>
          </Button>
        ) : null}
      </div>
    );
  } else if (c.myConfirmation && !changing) {
    body = (
      <div className="flex flex-col items-start gap-3">
        <p role="status" tabIndex={-1} data-focus className="font-bold">
          {t.waitingForOther(other)}
        </p>
        <Button variant="ghost" size="sm" onClick={change}>
          {t.changeAnswer}
        </Button>
      </div>
    );
  } else {
    body = <ConfirmStep connection={c} isHelper={isHelper} onDone={update} />;
  }

  return (
    <>
      <PageHeader title={t.title} back>
        <p className="text-lg">{isHelper ? t.withSenior(other) : t.withHelper(other)}</p>
        {c.scheduledFor ? (
          <p className="text-muted-foreground">
            {t.scheduled(formatWhen(c.scheduledFor, now ?? undefined))}
          </p>
        ) : null}
      </PageHeader>
      <div ref={bodyRef} className="flex flex-col gap-(--gap)">
        {body}
      </div>
    </>
  );
}
