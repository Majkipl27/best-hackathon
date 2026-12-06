"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { getOrgReports, markReportReviewed } from "@/lib/api/org";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { OrgMembership, ReportItem } from "@/lib/types";

import { errorText } from "../errors";
import { useNow } from "../use-now";

const t = pl.events.org;

function ReportCard({
  r,
  org,
  now,
  onChange,
}: {
  r: ReportItem;
  org: OrgMembership;
  now: Date | null;
  onChange: (r: ReportItem) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <li className="flex flex-col gap-2 border-b-(length:--line) border-(--color-outline-variant) py-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={r.reviewedAt ? "off" : "waiting"}>
          {r.reviewedAt ? t.reviewed : t.unreviewed}
        </StatusBadge>
        <span className="text-muted-foreground">{formatWhen(r.createdAt, now ?? undefined)}</span>
      </div>
      <p className="text-lg break-words whitespace-pre-line">{r.reason}</p>
      <p className="text-muted-foreground">{t.reportWho(r.reporterFirstName, r.targetFirstName)}</p>
      {r.eventId && r.eventTitle ? (
        <Link
          href={`/wydarzenia/${r.eventId}`}
          className="self-start text-(--color-link) underline underline-offset-4"
        >
          {t.reportEvent(r.eventTitle)}
        </Link>
      ) : null}
      {!r.reviewedAt ? (
        <Button
          variant="secondary"
          className="self-start"
          pending={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              onChange(await markReportReviewed(org.orgId, r.id));
            } catch (err) {
              setError(errorText(err, t.errors));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t.markReviewed}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="font-bold text-(--danger)">
          {error}
        </p>
      ) : null}
    </li>
  );
}

/** „Coś poszło nie tak” reports: all of them for the city coordinator, own events otherwise. */
export function OrgReports({ org }: { org: OrgMembership }) {
  const now = useNow();
  const { data, error, isLoading, mutate } = useSWR(["/api/org/reports", org.orgId], () =>
    getOrgReports(org.orgId),
  );
  if (error) return <ErrorState onRetry={() => mutate()} />;
  if (isLoading || !data) return <LoadingState />;
  return (
    <div className="flex flex-col gap-4">
      <p>{org.kind === "city" ? t.reportsIntro : t.reportsIntroOrg}</p>
      {data.length === 0 ? (
        <EmptyState title={t.noReports} />
      ) : (
        <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
          {data.map((r) => (
            <ReportCard
              key={r.id}
              r={r}
              org={org}
              now={now}
              onChange={(next) =>
                void mutate(
                  data.map((x) => (x.id === next.id ? next : x)),
                  { revalidate: false },
                )
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}
