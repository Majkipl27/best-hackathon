"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { CalendarPlus, GraduationCap } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { StatusBadge, type StatusTone } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { declineProposal, getOrgProposals } from "@/lib/api/org";
import { formatDay } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { OrgMembership, OrgProposal } from "@/lib/types";

import { errorText } from "../errors";
import { orgHref } from "./org-shell";

const t = pl.events.org;
const TONE: Record<OrgProposal["status"], StatusTone> = {
  new: "waiting",
  accepted: "done",
  declined: "off",
};

function ProposalCard({
  p,
  org,
  many,
  onChange,
}: {
  p: OrgProposal;
  org: OrgMembership;
  many: boolean;
  onChange: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decline() {
    setBusy(true);
    setError(null);
    try {
      await declineProposal(org.orgId, p.id);
      onChange();
    } catch (err) {
      setError(errorText(err, t.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 border-b-(length:--line) border-(--color-outline-variant) py-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={TONE[p.status]}>{t.proposalStatus[p.status]}</StatusBadge>
        {p.canLead ? (
          <StatusBadge tone="active" icon={GraduationCap}>
            {t.canLead}
          </StatusBadge>
        ) : null}
      </div>
      <p className="text-lg break-words whitespace-pre-line">{p.text}</p>
      <p className="text-muted-foreground">
        {t.fromWho(p.seniorFirstName, p.district)} · {formatDay(p.createdAt)}
        {p.category ? ` · ${p.category}` : ""}
      </p>
      {p.status === "new" ? (
        confirming ? (
          <div className="flex flex-col gap-2">
            <p className="font-bold">{t.declineConfirm}</p>
            <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_9em]">
              <Button variant="danger" pending={busy} onClick={() => void decline()}>
                {t.declineYes}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                {pl.common.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_11em]">
            <Button asChild variant="warm">
              <Link href={orgHref(`/organizacja/wydarzenia/nowe?propozycja=${p.id}`, org, many)}>
                <CalendarPlus aria-hidden />
                {t.makeEvent}
              </Link>
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              {t.decline}
            </Button>
          </div>
        )
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {p.orgName ? <span>{t.handledBy(p.orgName)}</span> : null}
          {p.eventId ? (
            <Button asChild variant="link">
              <Link href={`/wydarzenia/${p.eventId}`}>{t.seeEvent}</Link>
            </Button>
          ) : null}
        </div>
      )}
      {error ? (
        <p role="alert" className="font-bold text-(--danger)">
          {error}
        </p>
      ) : null}
    </li>
  );
}

/** Seniors' proposals in the city: new ones first; accept = prepare an event from it. */
export function OrgProposals({ org, many }: { org: OrgMembership; many: boolean }) {
  const { data, error, isLoading, mutate } = useSWR(["/api/org/proposals", org.orgId], () =>
    getOrgProposals(org.orgId),
  );
  if (error) return <ErrorState onRetry={() => mutate()} />;
  if (isLoading || !data) return <LoadingState />;
  if (data.length === 0) return <EmptyState title={t.noProposals} />;
  const sorted = [...data].sort((a, b) => Number(b.status === "new") - Number(a.status === "new"));
  return (
    <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
      {sorted.map((p) => (
        <ProposalCard key={p.id} p={p} org={org} many={many} onChange={() => void mutate()} />
      ))}
    </ul>
  );
}
