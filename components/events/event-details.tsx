"use client";

import { use, useEffect, useRef, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import {
  Accessibility,
  Building2,
  CalendarDays,
  Check,
  GraduationCap,
  HandHeart,
  MapPin,
  Ticket,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { ReadAloudButton } from "@/components/voice";
import { track } from "@/lib/analytics";
import { getMe } from "@/lib/api/account";
import { ApiClientError } from "@/lib/api/client";
import { cancelEventSignup, getEvent, signUpForEvent } from "@/lib/api/events";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { EventItem } from "@/lib/types";
import { speak, stopSpeaking, useIsSpeaking } from "@/lib/voice";

import { errorText, isSignedOut } from "./errors";
import { MySignupBadge } from "./event-row";
import { SignInLink } from "./events-list";
import { clock } from "./format";
import { SharePanel } from "./share-panel";
import { useNow } from "./use-now";

const t = pl.events;

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof MapPin;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-w-0 py-(--row-pad-y) pr-(--row-pad-x) pl-[calc(var(--row-pad-x)+2.25rem)]">
      <dt className="text-sm font-bold text-muted-foreground">
        <Icon
          aria-hidden
          className="icon absolute top-[calc(var(--row-pad-y)+0.25rem)] left-(--row-pad-x) text-primary"
        />
        {label}
      </dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

/** Accessibility facts, said both ways: a missing ramp matters as much as a present one. */
function AccessibilityList({ a }: { a: EventItem["accessibility"] }) {
  const items: { ok: boolean; text: string }[] = [];
  if (a.wheelchair !== undefined)
    items.push({
      ok: a.wheelchair,
      text: a.wheelchair ? t.accessibility.wheelchair : t.accessibility.noWheelchair,
    });
  if (a.toilet !== undefined)
    items.push({
      ok: a.toilet,
      text: a.toilet ? t.accessibility.toilet : t.accessibility.noToilet,
    });
  if (a.quietRoom) items.push({ ok: true, text: t.accessibility.quietRoom });
  return (
    <section aria-labelledby="a11y-title" className="flex flex-col gap-3">
      <h2 id="a11y-title" className="text-2xl font-bold break-words hyphens-auto">
        <Accessibility aria-hidden className="icon mr-2 inline align-[-0.15em]" />
        {t.accessibility.title}
      </h2>
      {items.length === 0 && !a.notes ? (
        <p className="text-muted-foreground">{t.accessibility.unknown}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((i) => (
            <li key={i.text} className="flex items-center gap-2">
              {i.ok ? (
                <Check aria-hidden className="icon shrink-0 text-(--success)" />
              ) : (
                <X aria-hidden className="icon shrink-0 text-(--danger)" />
              )}
              <span>{i.text}</span>
            </li>
          ))}
          {a.notes ? <li className="break-words">{a.notes}</li> : null}
        </ul>
      )}
    </section>
  );
}

type Busy = null | "signup" | "helper" | "companion" | "cancel" | "undo";

/**
 * The sign-up panel. One tap „Zapisz się” (companion switch above it, off by default); once
 * signed up: status, companion switch (changes the sign-up), „Wypisz się” with undo.
 */
function SignupPanel({
  event,
  canHelp,
  started,
  onChange,
}: {
  event: EventItem;
  canHelp: boolean;
  started: boolean;
  onChange: (e: EventItem) => void;
}) {
  const mine = event.mySignup;
  const [companion, setCompanion] = useState(mine?.needsCompanion ?? false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [lastCancelled, setLastCancelled] = useState<EventItem["mySignup"]>(null);
  // The pressed button disappears after sign-up / cancel: focus what replaced it (WCAG 2.4.3).
  const focusNext = useRef<"status" | "message" | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    (target === "status" ? statusRef : messageRef).current?.focus();
  }, [event, status]);

  async function run(kind: Busy, call: () => Promise<EventItem>, done?: string) {
    setBusy(kind);
    setError(null);
    setStatus(null);
    try {
      const updated = await call();
      onChange(updated);
      setCompanion(updated.mySignup?.needsCompanion ?? companion);
      if (done) setStatus(done);
      if (kind !== "companion") focusNext.current = kind === "cancel" ? "message" : "status";
    } catch (err) {
      setError(errorText(err, t.errors));
    } finally {
      setBusy(null);
    }
  }

  if (started) {
    return <p className="font-bold">{t.started}</p>;
  }

  const full = event.spotsLeft === 0;
  const helpersWanted = canHelp && event.volunteersNeeded > 0;

  return (
    <section
      aria-labelledby="signup-title"
      className="flex flex-col gap-4 rounded-(--radius) bg-card p-5 [border:var(--group-border)]"
    >
      <h2 id="signup-title" className="sr-only">
        {t.signUp}
      </h2>
      {mine ? (
        <>
          <div ref={statusRef} tabIndex={-1} role="status" className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <MySignupBadge signup={mine} />
            </div>
            {mine.status === "waitlist" ? <p>{t.waitlistInfo}</p> : null}
          </div>
          {mine.role === "participant" ? (
            <Switch
              id="companion"
              label={t.needCompanion}
              hint={mine.needsCompanion ? t.companionOn : t.needCompanionHint}
              checked={companion}
              onChange={(v) => {
                setCompanion(v);
                void run("companion", () =>
                  signUpForEvent(event.id, { role: "participant", needsCompanion: v }),
                );
              }}
            />
          ) : null}
          <Button
            variant="secondary"
            pending={busy === "cancel"}
            disabled={busy !== null}
            onClick={() => {
              setLastCancelled(mine);
              void run("cancel", () => cancelEventSignup(event.id), t.cancelled);
            }}
          >
            {t.cancelSignup}
          </Button>
        </>
      ) : (
        <>
          <Switch
            id="companion"
            label={t.needCompanion}
            hint={t.needCompanionHint}
            checked={companion}
            onChange={setCompanion}
          />
          <Button
            variant="warm"
            size="lg"
            pending={busy === "signup"}
            disabled={busy !== null}
            onClick={() =>
              void run("signup", () =>
                signUpForEvent(event.id, { role: "participant", needsCompanion: companion }).then(
                  (e) => {
                    track("event_signup", { role: "participant", needsCompanion: companion });
                    return e;
                  },
                ),
              )
            }
          >
            {full ? t.joinWaitlist : t.signUp}
          </Button>
          {helpersWanted ? (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <p>{t.helperHint(event.volunteersNeeded)}</p>
              <Button
                variant="secondary"
                pending={busy === "helper"}
                disabled={busy !== null}
                onClick={() =>
                  void run("helper", () =>
                    signUpForEvent(event.id, { role: "helper", needsCompanion: false }).then(
                      (e) => {
                        track("event_signup", { role: "helper", needsCompanion: false });
                        return e;
                      },
                    ),
                  )
                }
              >
                <HandHeart aria-hidden />
                {t.helperSignUp}
              </Button>
            </div>
          ) : null}
        </>
      )}
      <p ref={messageRef} tabIndex={-1} role="status" aria-live="polite" className="font-bold">
        {status}
        {status === t.cancelled && lastCancelled ? (
          <Button
            variant="ghost"
            size="sm"
            className="ml-2"
            pending={busy === "undo"}
            disabled={busy !== null}
            onClick={() =>
              void run("undo", () =>
                signUpForEvent(event.id, {
                  role: lastCancelled.role,
                  needsCompanion: lastCancelled.needsCompanion,
                }),
              )
            }
          >
            {pl.common.undo}
          </Button>
        ) : null}
      </p>
      {busy ? <p className="text-muted-foreground">{pl.common.loading}</p> : null}
      {error ? (
        <p role="alert" className="font-bold text-(--danger)">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** Event details (§5.6): plain facts, accessibility, one-tap sign-up, „Podaj dalej”. */
export function EventDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const now = useNow();
  const speaking = useIsSpeaking();
  const { data: event, error, isLoading, mutate } = useSWR(["/api/events", id], () => getEvent(id));
  const { data: me } = useSWR("/api/me", getMe);
  const { mutate: mutateKey } = useSWRConfig();

  if (error) {
    if (isSignedOut(error)) return <EmptyState title={t.signInFirst} action={<SignInLink />} />;
    if (error instanceof ApiClientError && error.status === 404) {
      return (
        <>
          <PageHeader title={t.title} back="/wydarzenia" />
          <EmptyState title={t.notFound} />
        </>
      );
    }
    return <ErrorState onRetry={() => mutate()} />;
  }
  if (isLoading || !event) return <LoadingState shape="page" />;

  const when = `${formatWhen(event.startsAt, now ?? undefined)}–${clock(event.endsAt)}`;
  const place = `${event.placeName}, ${event.address}`;
  const started = !!now && new Date(event.startsAt) <= now;

  return (
    <>
      <PageHeader title={event.title} back="/wydarzenia">
        <div className="flex flex-wrap items-center gap-2">
          {event.seniorsTeach ? (
            <StatusBadge tone="active" icon={GraduationCap}>
              {t.seniorsTeach}
            </StatusBadge>
          ) : null}
          <ReadAloudButton
            speaking={speaking}
            onClick={() =>
              speaking ? stopSpeaking() : void speak(t.readAloudText(event.title, when, place))
            }
          />
        </div>
      </PageHeader>

      {/* Lista: the facts as one grouped list. */}
      <dl className="lista-group flex min-w-0 flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card [border:var(--group-border)]">
        <Fact icon={CalendarDays} label={t.when}>
          {when}
        </Fact>
        <Fact icon={MapPin} label={t.place}>
          <span className="font-bold">{event.placeName}</span>
          <br />
          {event.address}
        </Fact>
        <Fact icon={Building2} label={t.organizer}>
          {event.orgName}
        </Fact>
        <Fact icon={Ticket} label={t.details}>
          {event.isFree ? t.free : t.paid}
          {" · "}
          {event.spotsLeft == null ? t.noLimit : t.spotsLeft(event.spotsLeft)}
        </Fact>
      </dl>

      <SignupPanel
        event={event}
        canHelp={!!me?.canHelp}
        started={started}
        onChange={(e) => {
          void mutate(e, { revalidate: false });
          void mutateKey("/api/events"); // list and home teaser show my sign-up too
        }}
      />

      {event.description ? (
        <section aria-labelledby="about-title" className="flex flex-col gap-2">
          <h2 id="about-title" className="text-2xl font-bold">
            {t.about}
          </h2>
          <p className="break-words whitespace-pre-line">{event.description}</p>
        </section>
      ) : null}

      <AccessibilityList a={event.accessibility} />

      <SharePanel event={event} />
    </>
  );
}
