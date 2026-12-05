"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { HandHeart, MessageCircle } from "lucide-react";

import { Card, PageHeader } from "@/components/app-chrome";
import { ReportActions } from "@/components/report-actions";
import { CategoryChip } from "@/components/category";
import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  cancelAnnouncement,
  getConnections,
  getMyAnnouncements,
  getNearbyAnnouncements,
  getSuggestions,
} from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import type { Announcement, Connection, Profile } from "@/lib/types";

import { AnnouncementFacts } from "./announcement-card";
import { useCategories, useNow } from "./hooks";
import { MeGate } from "./me-gate";
import { InlineConfirm } from "./inline-confirm";
import { OfferDecision } from "./offer-decision";
import { OfferForm } from "./offer-form";
import { ANNOUNCEMENT_TONE, CONNECTION_TONE } from "./status";

/**
 * §21 has no GET /api/announcements/:id, so the announcement comes from the lists the
 * viewer can see: their own, nearby, or their suggestions.
 */
async function findAnnouncement(id: string): Promise<Announcement | null> {
  const mine = await getMyAnnouncements();
  const own = mine.find((a) => a.id === id);
  if (own) return own;
  const [nearby, suggestions] = await Promise.all([
    getNearbyAnnouncements({ maxKm: 50 }),
    getSuggestions(),
  ]);
  return (
    nearby.find((a) => a.id === id) ??
    suggestions.find((s) => s.announcement?.id === id)?.announcement ??
    null
  );
}

export function AnnouncementDetails({ id }: { id: string }) {
  return (
    <MeGate header={<PageHeader title={pl.suggestion.details} back="/ogloszenia" />}>
      {(me) => <Details id={id} me={me} />}
    </MeGate>
  );
}

function Details({ id, me }: { id: string; me: Profile }) {
  const router = useRouter();
  const {
    data: a,
    error,
    isLoading,
    mutate,
  } = useSWR(["announcement", id], () => findAnnouncement(id));
  const conns = useSWR("/api/connections", getConnections, { refreshInterval: 10_000 });
  const { byId } = useCategories();
  const now = useNow();

  if (isLoading) return <LoadingState variant="detail" />;
  if (error) return <ErrorState onRetry={() => void mutate()} />;
  if (!a) {
    return (
      <>
        <PageHeader title={pl.suggestion.details} back="/ogloszenia" />
        <EmptyState title={pl.suggestion.notFound}>
          <Button asChild variant="link" className="w-fit">
            <Link href="/ogloszenia?widok=okolica">{pl.suggestion.seeNearby}</Link>
          </Button>
        </EmptyState>
      </>
    );
  }

  const owner = a.seniorId === me.id;
  const category = byId.get(a.categoryId);
  const related = (conns.data ?? []).filter((c) => c.announcementId === a.id);

  return (
    <>
      <PageHeader title={a.title} back="/ogloszenia" />
      <Card as="article">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {category ? (
            <CategoryChip
              categoryId={a.categoryId}
              name={category.namePl}
              icon={category.icon}
              className="max-w-full"
            />
          ) : (
            <span />
          )}
          {owner ? (
            <StatusBadge tone={ANNOUNCEMENT_TONE[a.status]}>
              {pl.announcement.status[a.status]}
            </StatusBadge>
          ) : null}
        </div>
        {!owner ? <p className="font-bold">{pl.suggestion.from(a.seniorFirstName)}</p> : null}
        {!owner && a.addressForm ? (
          <p className="text-muted-foreground">{pl.announcement.addressAs(a.addressForm)}</p>
        ) : null}
        {a.description ? <p className="text-lg [overflow-wrap:anywhere]">{a.description}</p> : null}
        <AnnouncementFacts a={a} now={now} showDistance={!owner} />
      </Card>

      {owner ? (
        <OwnerPart
          a={a}
          related={related}
          voiceMode={me.voiceMode}
          loading={conns.isLoading}
          onConnection={() => void conns.mutate()}
          onAnnouncement={(next) => void mutate(next, { revalidate: false })}
        />
      ) : (
        <>
          <HelperPart a={a} mine={related.find((c) => c.helperId === me.id)} />
          <ReportActions
            targetId={a.seniorId}
            targetName={a.seniorFirstName}
            onBlocked={() => router.push("/ogloszenia?widok=okolica")}
          />
        </>
      )}
    </>
  );
}

function OwnerPart({
  a,
  related,
  voiceMode,
  loading,
  onConnection,
  onAnnouncement,
}: {
  a: Announcement;
  related: Connection[];
  voiceMode: boolean;
  loading: boolean;
  onConnection: () => void;
  onAnnouncement: (a: Announcement) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const offersRef = useRef<HTMLHeadingElement>(null);
  const live = related.filter((c) => c.status !== "declined" && c.status !== "cancelled");

  const [pending, setPending] = useState(false);
  async function cancel() {
    setPending(true);
    try {
      onAnnouncement(await cancelAnnouncement(a.id));
      onConnection();
      setConfirm(false);
    } catch {
      setMsg(pl.connection.actionFailed);
    }
    setPending(false);
  }

  return (
    <>
      <section aria-labelledby="offers" className="flex flex-col gap-(--gap)">
        <h2 id="offers" ref={offersRef} tabIndex={-1} className="text-2xl font-bold outline-none">
          {pl.connection.offersTitle}
        </h2>
        {loading ? (
          <LoadingState />
        ) : live.length === 0 ? (
          <EmptyState title={pl.connection.noOffersYet} />
        ) : (
          live.map((c) =>
            c.status === "offered" ? (
              <OfferDecision
                key={c.id}
                connection={c}
                voiceMode={voiceMode}
                onChange={() => {
                  onConnection();
                  // The answered offer card is gone: keep the place for keyboard users.
                  offersRef.current?.focus();
                }}
              />
            ) : (
              <Card key={c.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-lg font-bold">{pl.connection.helpsYou(c.helperFirstName)}</p>
                  <StatusBadge tone={CONNECTION_TONE[c.status]}>
                    {pl.connection.status[c.status]}
                  </StatusBadge>
                </div>
                <Button asChild size="lg">
                  <Link href={`/rozmowy/${c.id}`}>
                    <MessageCircle aria-hidden />
                    <span>{pl.suggestion.goToConversation}</span>
                  </Link>
                </Button>
              </Card>
            ),
          )
        )}
      </section>

      {a.status === "open" || a.status === "matched" ? (
        <section className="flex flex-col gap-3">
          {confirm ? (
            <InlineConfirm
              question={pl.announcement.cancelConfirm}
              confirmLabel={pl.announcement.cancel}
              cancelLabel={pl.connection.keep}
              danger
              pending={pending}
              onConfirm={() => void cancel()}
              onCancel={() => setConfirm(false)}
            />
          ) : (
            <Button variant="secondary" onClick={() => setConfirm(true)}>
              {pl.announcement.cancel}
            </Button>
          )}
          <StatusMessage className="text-(--danger)">{msg}</StatusMessage>
        </section>
      ) : null}
    </>
  );
}

function HelperPart({ a, mine }: { a: Announcement; mine: Connection | undefined }) {
  const params = useSearchParams();
  const [open, setOpen] = useState(params.get("pomoc") === "1");

  if (mine && (mine.status === "offered" || mine.status === "accepted")) {
    return (
      <Card>
        <p className="text-lg font-bold">
          {mine.status === "offered" ? pl.suggestion.alreadyOffered : pl.connection.status.accepted}
        </p>
        <Button asChild size="lg">
          <Link href={`/rozmowy/${mine.id}`}>
            <MessageCircle aria-hidden />
            <span>{pl.suggestion.goToConversation}</span>
          </Link>
        </Button>
      </Card>
    );
  }
  if (a.status !== "open") return <EmptyState title={pl.suggestion.notOpen} />;
  if (open) return <OfferForm announcementId={a.id} />;
  return (
    <Button size="lg" onClick={() => setOpen(true)}>
      <HandHeart aria-hidden />
      <span>{pl.suggestion.helpCta}</span>
    </Button>
  );
}
