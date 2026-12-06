"use client";

import Link from "next/link";
import useSWR from "swr";
import { ChevronRight } from "lucide-react";

import { Card, PageHeader } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { getConnections } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import { formatWhen } from "@/lib/copy/format";
import type { Connection, Profile } from "@/lib/types";

import { useNow } from "./hooks";
import { MeGate } from "./me-gate";
import { CONNECTION_TONE } from "./status";

/** Waiting for my answer first, then active, then the rest (newest first within each). */
const rank = (c: Connection, myId: string) =>
  c.status === "offered" && c.seniorId === myId
    ? 0
    : c.status === "accepted" || c.status === "offered"
      ? 1
      : 2;

export function ConnectionsList() {
  return (
    <>
      <PageHeader title={pl.connection.listTitle} back="/" />
      <MeGate>{(me) => <List me={me} />}</MeGate>
    </>
  );
}

function List({ me }: { me: Profile }) {
  const { data, error, isLoading, mutate } = useSWR("/api/connections", getConnections, {
    refreshInterval: 10_000,
  });
  const now = useNow();

  return (
    <>
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={() => void mutate()} />
      ) : !data || data.length === 0 ? (
        <EmptyState title={pl.connection.listEmpty}>{pl.connection.listEmptyHint}</EmptyState>
      ) : (
        <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
          {[...data]
            .sort((a, b) => rank(a, me.id) - rank(b, me.id))
            .map((c) => {
              const helper = c.helperId === me.id;
              const waitingForMe = c.status === "offered" && !helper;
              return (
                // A row like the others: „Czeka na Ciebie” (badge text) and the sort order mark the offer.
                <Card as="li" key={c.id}>
                  <Link
                    href={`/rozmowy/${c.id}`}
                    className="flex min-h-(--tap) items-center justify-between gap-3"
                  >
                    <span className="flex min-w-0 flex-col gap-2">
                      <span className="text-xl font-bold [overflow-wrap:anywhere]">
                        {helper
                          ? pl.connection.youHelp(c.seniorFirstName)
                          : waitingForMe
                            ? pl.connection.offerTitle(c.helperFirstName)
                            : pl.connection.helpsYou(c.helperFirstName)}
                      </span>
                      {helper && c.seniorAddressForm ? (
                        <span className="text-muted-foreground">
                          {pl.connection.addressAs(c.seniorAddressForm)}
                        </span>
                      ) : null}
                      <span className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone={CONNECTION_TONE[c.status]}>
                          {waitingForMe
                            ? pl.connection.waitingForYou
                            : pl.connection.status[c.status]}
                        </StatusBadge>
                        {c.scheduledFor && c.status === "accepted" ? (
                          <span>{pl.connection.scheduled(formatWhen(c.scheduledFor, now))}</span>
                        ) : null}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="icon shrink-0 text-muted-foreground" />
                  </Link>
                </Card>
              );
            })}
        </ul>
      )}
    </>
  );
}
