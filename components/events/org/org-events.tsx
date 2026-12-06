"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { Eye, Pencil, Plus } from "lucide-react";
import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { getOrgEvents } from "@/lib/api/org";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { OrgMembership } from "@/lib/types";

import { DateBlock } from "../event-row";
import { useNow } from "../use-now";
import { orgHref } from "./org-shell";

const t = pl.events.org;

/** The org's events (upcoming + last 30 days) with the numbers that matter for planning. */
export function OrgEvents({ org, many }: { org: OrgMembership; many: boolean }) {
  const now = useNow();
  const added = useSearchParams().get("dodano") === "1";
  const { data, error, isLoading, mutate } = useSWR(["/api/org/events", org.orgId], () =>
    getOrgEvents(org.orgId),
  );
  const add = (
    <Button asChild variant="warm" className="self-start">
      <Link href={orgHref("/organizacja/wydarzenia/nowe", org, many)}>
        <Plus aria-hidden />
        {t.addEvent}
      </Link>
    </Button>
  );

  if (error) return <ErrorState onRetry={() => mutate()} />;
  if (isLoading || !data) return <LoadingState />;
  if (data.length === 0) return <EmptyState title={t.noEvents} action={add} />;

  return (
    <div className="flex flex-col gap-4">
      <StatusMessage>{added ? t.created : null}</StatusMessage>
      {add}
      <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
        {data.map((e) => {
          const ended = !!now && new Date(e.endsAt) < now;
          return (
            <li
              key={e.id}
              className="@container/event flex min-w-0 flex-wrap gap-4 border-b-(length:--line) border-(--color-outline-variant) py-4"
            >
              <DateBlock iso={e.startsAt} />
              <div className="flex min-w-0 flex-[1_1_14em] flex-col gap-1">
                <h2 className="text-xl font-bold break-words">{e.title}</h2>
                <p>{formatWhen(e.startsAt, now ?? undefined)}</p>
                <p className="text-muted-foreground">
                  {t.going(e.goingCount, e.capacity)}
                  {e.waitlistCount ? ` · ${t.waitlist(e.waitlistCount)}` : ""}
                  {e.volunteersNeeded ? ` · ${t.helpers(e.helpersGoing, e.volunteersNeeded)}` : ""}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {ended ? <StatusBadge tone="off">{t.ended}</StatusBadge> : null}
                  {e.fromProposalId ? (
                    <StatusBadge tone="active">{t.fromProposal}</StatusBadge>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link href={orgHref(`/organizacja/wydarzenia/${e.id}`, org, many)}>
                      <Pencil aria-hidden />
                      {t.edit}
                      <span className="sr-only">: {e.title}</span>
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/wydarzenia/${e.id}`}>
                      <Eye aria-hidden />
                      {t.preview}
                      <span className="sr-only">: {e.title}</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
