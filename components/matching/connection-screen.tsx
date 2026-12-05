"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { CalendarCheck, Phone, X } from "lucide-react";

import { Card, PageHeader } from "@/components/app-chrome";
import { ReportActions } from "@/components/report-actions";
import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { cancelConnection, getConnection, sharePhone } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import { formatWhen } from "@/lib/copy/format";
import type { Connection, Profile } from "@/lib/types";

import { Chat } from "./chat";
import { useNow } from "./hooks";
import { MeGate } from "./me-gate";
import { InlineConfirm } from "./inline-confirm";
import { MeetingTips } from "./meeting-tips";
import { OfferDecision } from "./offer-decision";
import { CONNECTION_TONE } from "./status";

const CHAT_OPEN = new Set(["accepted", "done", "problem"]);

/**
 * When to offer „Czy pomoc się odbyła?” (§5.5). With an agreed time: only after it (Events'
 * job also sends `confirm_prompt` then). Without one we can't know when they met, and nothing
 * else leads there, so it shows from acceptance on, framed as „after the meeting”.
 */
function confirmState(c: Connection, now: Date | undefined): "hidden" | "after" | "now" {
  if (c.status !== "accepted") return "hidden";
  if (!c.scheduledFor) return "after";
  return now && now.getTime() >= Date.parse(c.scheduledFor) ? "now" : "hidden";
}

/** „+48 600 000 002”: easier to read and to say aloud than one long number. */
const formatPhone = (p: string) => {
  const m = /^\+48(\d{3})(\d{3})(\d{3})$/.exec(p.replace(/\s+/g, ""));
  return m ? `+48 ${m[1]} ${m[2]} ${m[3]}` : p;
};

export function ConnectionScreen({ id }: { id: string }) {
  return (
    <MeGate header={<PageHeader title={pl.nav.messages} back="/rozmowy" />}>
      {(me) => <Screen id={id} me={me} />}
    </MeGate>
  );
}

function Screen({ id, me }: { id: string; me: Profile }) {
  // Status changes (accepted, cancelled) show up without a reload.
  const {
    data: c,
    error,
    isLoading,
    mutate,
  } = useSWR(["/api/connections", id], () => getConnection(id), {
    // Poll for status changes; stop once it's gone (404) instead of asking every 5 s.
    refreshInterval: (latest) => (latest ? 5_000 : 0),
    shouldRetryOnError: false,
  });
  const now = useNow();

  if (isLoading) return <LoadingState shape="page" />;
  if (error || !c) {
    const missing = error instanceof ApiClientError && error.status === 404;
    return (
      <>
        <PageHeader title={pl.nav.messages} back="/rozmowy" />
        {missing ? (
          <EmptyState title={pl.connection.notFound} />
        ) : (
          <ErrorState onRetry={() => void mutate()} />
        )}
      </>
    );
  }

  const helper = c.helperId === me.id;
  const other = helper ? c.seniorFirstName : c.helperFirstName;
  return (
    <ConnectionView
      c={c}
      me={me}
      helper={helper}
      other={other}
      now={now}
      set={(next) => void mutate(next, { revalidate: false })}
    />
  );
}

function ConnectionView({
  c,
  me,
  helper,
  other,
  now,
  set,
}: {
  c: Connection;
  me: { id: string; voiceMode: boolean };
  helper: boolean;
  other: string;
  now: Date | undefined;
  set: (c: Connection) => void;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const justSent = params.get("wyslano") === "1";
  // After „Tak, zgadzam się” / „Wyślij” the button is gone: focus the new status instead.
  const statusRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(justSent);
  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    statusRef.current?.focus();
  }, [c.status]);

  const offerForMe = c.status === "offered" && !helper;
  const title = helper
    ? pl.connection.youHelp(other)
    : offerForMe
      ? pl.connection.waitingForYou
      : pl.connection.helpsYou(other);

  return (
    <>
      <PageHeader title={title} back="/rozmowy">
        {helper && c.seniorAddressForm ? (
          <p className="text-lg">{pl.connection.addressAs(c.seniorAddressForm)}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={CONNECTION_TONE[c.status]}>
            {pl.connection.status[c.status]}
          </StatusBadge>
          {c.scheduledFor && c.status === "accepted" ? (
            <span className="flex items-center gap-2 font-bold">
              <CalendarCheck aria-hidden className="icon" />
              {pl.connection.scheduled(formatWhen(c.scheduledFor, now))}
            </span>
          ) : null}
        </div>
        <Button asChild variant="link" className="w-fit">
          <Link href={`/ogloszenia/${c.announcementId}`}>{pl.suggestion.details}</Link>
        </Button>
      </PageHeader>

      {offerForMe ? (
        <OfferDecision
          connection={c}
          voiceMode={me.voiceMode}
          onChange={(next) => {
            pendingFocus.current = true;
            set(next);
          }}
        />
      ) : (
        <div ref={statusRef} tabIndex={-1} role="status" className="outline-none">
          {justSent && c.status === "offered" ? (
            <p className="text-lg font-bold">{pl.connection.sent}</p>
          ) : null}
          <StatusLine c={c} helper={helper} other={other} />
        </div>
      )}

      {c.status === "accepted" ? (
        <>
          <PhoneCard c={c} other={other} onChange={set} />
          <MeetingTips voiceMode={me.voiceMode} />
        </>
      ) : null}

      {offerForMe ? null : (
        <Chat
          connectionId={c.id}
          myId={me.id}
          otherName={other}
          canWrite={CHAT_OPEN.has(c.status)}
          closedText={c.status === "offered" ? pl.chat.closedUntilAccepted : pl.chat.closed}
          voiceMode={me.voiceMode}
        />
      )}

      {confirmState(c, now) === "now" ? (
        <Button asChild variant="secondary" size="lg">
          <Link href={`/potwierdz/${c.id}`}>{pl.connection.confirmCta}</Link>
        </Button>
      ) : confirmState(c, now) === "after" ? (
        <section aria-labelledby="after-meeting" className="flex flex-col gap-2">
          <h2 id="after-meeting" className="text-lg font-bold">
            {pl.connection.afterMeeting}
          </h2>
          <Button asChild variant="secondary" className="w-fit">
            <Link href={`/potwierdz/${c.id}`}>{pl.connection.confirmCta}</Link>
          </Button>
        </section>
      ) : null}
      {c.status === "accepted" || (c.status === "offered" && helper) ? (
        <CancelButton c={c} helper={helper} onChange={set} />
      ) : null}
      {/* R5: report / block everywhere; /pomoc sends people here to report a person. */}
      <ReportActions
        targetId={helper ? c.seniorId : c.helperId}
        targetName={other}
        connectionId={c.id}
        onBlocked={() => router.push("/rozmowy")}
      />
    </>
  );
}

function StatusLine({ c, helper, other }: { c: Connection; helper: boolean; other: string }) {
  const text =
    c.status === "offered"
      ? pl.connection.waitingFor(other)
      : c.status === "accepted"
        ? helper
          ? pl.connection.accepted(other)
          : pl.connection.acceptedForSenior
        : c.status === "declined"
          ? pl.connection.declinedInfo
          : c.status === "cancelled"
            ? pl.connection.cancelledInfo
            : null;
  return text ? <p className="text-lg font-bold">{text}</p> : null;
}

/**
 * Phone numbers (§5.4, R5): each person shares only their own number, with their own tap.
 * `c.phone` is the other person's number, present only once *they* shared it.
 */
function PhoneCard({
  c,
  other,
  onChange,
}: {
  c: Connection;
  other: string;
  onChange: (c: Connection) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const shared = c.myPhoneShared;
  // The confirmation (and its focused button) disappears: focus the result instead.
  const sharedRef = useRef<HTMLParagraphElement>(null);
  const pendingFocus = useRef(false);
  useEffect(() => {
    if (shared && pendingFocus.current) {
      pendingFocus.current = false;
      sharedRef.current?.focus();
    }
  }, [shared]);

  async function share() {
    setSending(true);
    try {
      pendingFocus.current = true;
      onChange(await sharePhone(c.id));
      setConfirm(false);
    } catch {
      setMsg(pl.connection.actionFailed);
    } finally {
      setSending(false);
    }
  }

  return (
    <Card as="section" aria-label={pl.connection.phoneLabel}>
      {c.phone ? (
        <>
          <p className="text-sm font-bold text-muted-foreground">{pl.connection.phoneLabel}</p>
          <p className="text-2xl font-bold tabular-nums">{formatPhone(c.phone)}</p>
          <Button asChild size="lg">
            <a href={`tel:${c.phone.replace(/\s+/g, "")}`}>
              <Phone aria-hidden />
              <span>{pl.connection.call}</span>
            </a>
          </Button>
        </>
      ) : (
        <p>{pl.connection.otherPhoneHidden(other)}</p>
      )}
      {shared ? (
        <p ref={sharedRef} tabIndex={-1} role="status" className="font-bold outline-none">
          {pl.connection.phoneShared}
        </p>
      ) : confirm ? (
        <InlineConfirm
          question={pl.connection.shareConfirm(other)}
          confirmLabel={pl.common.yes}
          cancelLabel={pl.common.no}
          pending={sending}
          onConfirm={() => void share()}
          onCancel={() => setConfirm(false)}
        />
      ) : (
        <Button variant="secondary" size="lg" onClick={() => setConfirm(true)}>
          <Phone aria-hidden />
          <span>{pl.connection.sharePhone}</span>
        </Button>
      )}
      <StatusMessage className="text-(--danger)">{shared ? null : msg}</StatusMessage>
    </Card>
  );
}

function CancelButton({
  c,
  helper,
  onChange,
}: {
  c: Connection;
  helper: boolean;
  onChange: (c: Connection) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const label = c.status === "offered" && helper ? pl.connection.withdraw : pl.connection.cancel;

  async function cancel() {
    setSending(true);
    try {
      onChange(await cancelConnection(c.id));
      setConfirm(false);
      setMsg(c.status === "accepted" && !helper ? pl.connection.cancelledKind : null);
    } catch {
      setMsg(pl.connection.actionFailed);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {confirm ? (
        <InlineConfirm
          question={pl.connection.cancelConfirm}
          confirmLabel={label}
          cancelLabel={pl.connection.keep}
          danger
          pending={sending}
          onConfirm={() => void cancel()}
          onCancel={() => setConfirm(false)}
        />
      ) : (
        <Button variant="ghost" onClick={() => setConfirm(true)}>
          <X aria-hidden />
          <span>{label}</span>
        </Button>
      )}
      <StatusMessage>{msg}</StatusMessage>
    </div>
  );
}
