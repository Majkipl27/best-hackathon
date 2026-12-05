"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { CalendarCheck, Phone, X } from "lucide-react";

import { Card, PageHeader } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { cancelConnection, getConnection, sharePhone } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import { formatWhen } from "@/lib/copy/format";
import type { Connection } from "@/lib/types";

import { Chat } from "./chat";
import { useMe, useNow } from "./hooks";
import { InlineConfirm } from "./inline-confirm";
import { MeetingTips } from "./meeting-tips";
import { OfferDecision } from "./offer-decision";
import { CONNECTION_TONE } from "./status";

const CHAT_OPEN = new Set(["accepted", "done", "problem"]);

/** „+48 600 000 002”: easier to read and to say aloud than one long number. */
const formatPhone = (p: string) => {
  const m = /^\+48(\d{3})(\d{3})(\d{3})$/.exec(p.replace(/\s+/g, ""));
  return m ? `+48 ${m[1]} ${m[2]} ${m[3]}` : p;
};

export function ConnectionScreen({ id }: { id: string }) {
  const { data: me } = useMe();
  // Status changes (accepted, cancelled) show up without a reload.
  const {
    data: c,
    error,
    isLoading,
    mutate,
  } = useSWR(["/api/connections", id], () => getConnection(id), { refreshInterval: 5_000 });
  const now = useNow();

  if (isLoading || !me) return <LoadingState />;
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
  const set = (next: Connection) => void mutate(next, { revalidate: false });

  return (
    <>
      <PageHeader
        title={helper ? pl.connection.youHelp(other) : pl.connection.helpsYou(other)}
        back="/rozmowy"
      >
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
        <Link href={`/ogloszenia/${c.announcementId}`} className="text-primary underline">
          {pl.suggestion.details}
        </Link>
      </PageHeader>

      {c.status === "offered" && !helper ? (
        <OfferDecision connection={c} voiceMode={me.voiceMode} onChange={set} />
      ) : (
        <StatusLine c={c} helper={helper} other={other} />
      )}

      {c.status === "accepted" ? (
        <>
          <PhoneCard c={c} onChange={set} />
          <MeetingTips voiceMode={me.voiceMode} />
        </>
      ) : null}

      {c.status === "offered" && !helper ? null : (
        <Chat
          connectionId={c.id}
          myId={me.id}
          otherName={other}
          canWrite={CHAT_OPEN.has(c.status)}
          closedText={c.status === "offered" ? pl.chat.closedUntilAccepted : pl.chat.closed}
          voiceMode={me.voiceMode}
        />
      )}

      {c.status === "accepted" ? (
        <>
          <Button asChild variant="secondary" size="lg">
            <Link href={`/potwierdz/${c.id}`}>{pl.connection.confirmCta}</Link>
          </Button>
          <CancelButton c={c} helper={helper} onChange={set} />
        </>
      ) : c.status === "offered" && helper ? (
        <CancelButton c={c} helper={helper} onChange={set} />
      ) : null}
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
          : null
        : c.status === "declined"
          ? pl.connection.declinedInfo
          : c.status === "cancelled"
            ? pl.connection.cancelledInfo
            : null;
  return text ? <p className="text-lg font-bold">{text}</p> : null;
}

/** „Udostępnij numer telefonu” after both accept; then the other person's number to call. */
function PhoneCard({ c, onChange }: { c: Connection; onChange: (c: Connection) => void }) {
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (c.phone) {
    return (
      <Card>
        <p className="text-sm font-bold text-muted-foreground">{pl.connection.phoneLabel}</p>
        <p className="text-2xl font-bold tabular-nums">{formatPhone(c.phone)}</p>
        <Button asChild size="lg">
          <a href={`tel:${c.phone.replace(/\s+/g, "")}`}>
            <Phone aria-hidden />
            <span>{pl.connection.call}</span>
          </a>
        </Button>
      </Card>
    );
  }

  async function share() {
    try {
      onChange(await sharePhone(c.id));
      setMsg(pl.connection.phoneShared);
    } catch {
      setMsg(pl.connection.actionFailed);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {confirm ? (
        <InlineConfirm
          question={pl.connection.shareConfirm}
          confirmLabel={pl.common.yes}
          cancelLabel={pl.common.no}
          onConfirm={() => void share()}
          onCancel={() => setConfirm(false)}
        />
      ) : (
        <Button variant="secondary" size="lg" onClick={() => setConfirm(true)}>
          <Phone aria-hidden />
          <span>{pl.connection.sharePhone}</span>
        </Button>
      )}
      <StatusMessage>{msg}</StatusMessage>
    </div>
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
  const label = c.status === "offered" && helper ? pl.connection.withdraw : pl.connection.cancel;

  async function cancel() {
    try {
      onChange(await cancelConnection(c.id));
      setConfirm(false);
      setMsg(c.status === "accepted" && !helper ? pl.connection.cancelledKind : null);
    } catch {
      setMsg(pl.connection.actionFailed);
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
