"use client";

import { useState } from "react";
import useSWR from "swr";
import { Phone } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { getOrgSupportContacts, setSupportContactStatus } from "@/lib/api/org";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { OrgMembership, OrgSupportContact } from "@/lib/types";

import { errorText } from "../errors";
import { useNow } from "../use-now";

const t = pl.events.org;

function ContactCard({
  c,
  org,
  now,
  onChange,
}: {
  c: OrgSupportContact;
  org: OrgMembership;
  now: Date | null;
  onChange: (c: OrgSupportContact) => void;
}) {
  const [busy, setBusy] = useState<false | "contacted" | "closed">(false);
  const [error, setError] = useState<string | null>(null);
  const overdue = c.status === "new" && !!now && new Date(c.dueAt) < now;

  async function set(status: "contacted" | "closed") {
    setBusy(status);
    setError(null);
    try {
      onChange(await setSupportContactStatus(org.orgId, c.id, status));
    } catch (err) {
      setError(errorText(err, t.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 border-b-(length:--line) border-border py-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          tone={c.status === "new" ? "waiting" : c.status === "contacted" ? "done" : "off"}
        >
          {t.contactStatus[c.status]}
        </StatusBadge>
        {overdue ? <StatusBadge tone="problem">{t.overdue}</StatusBadge> : null}
        {c.escalatedAt ? <StatusBadge tone="problem">{t.escalated}</StatusBadge> : null}
      </div>
      <h2 className="text-xl font-bold">
        {c.firstName} · {t.topicNames[c.topic] ?? c.topic}
      </h2>
      <p>{t.callBy(formatWhen(c.dueAt, now ?? undefined))}</p>
      {c.phone ? (
        <Button asChild size="lg">
          <a href={`tel:${c.phone.replace(/\s/g, "")}`}>
            <Phone aria-hidden />
            {t.callNow(c.firstName)} {c.phone}
          </a>
        </Button>
      ) : (
        <p className="text-muted-foreground">{t.noPhone}</p>
      )}
      {c.status === "new" ? (
        <div className="flex flex-wrap gap-2 [&>*]:flex-[1_1_9em]">
          <Button
            variant="secondary"
            disabled={busy !== false}
            pending={busy === "contacted"}
            onClick={() => void set("contacted")}
          >
            {t.markContacted}
          </Button>
          <Button
            variant="ghost"
            disabled={busy !== false}
            pending={busy === "closed"}
            onClick={() => void set("closed")}
          >
            {t.markClosed}
          </Button>
        </div>
      ) : c.status === "contacted" ? (
        <Button
          variant="ghost"
          className="self-start"
          disabled={busy !== false}
          pending={busy === "closed"}
          onClick={() => void set("closed")}
        >
          {t.markClosed}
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

/** Call-back requests (§5.2): first name, phone, topic, due time. Never a transcript. */
export function OrgContacts({ org }: { org: OrgMembership }) {
  const now = useNow();
  const { data, error, isLoading, mutate } = useSWR(["/api/org/contacts", org.orgId], () =>
    getOrgSupportContacts(org.orgId),
  );
  if (error) return <ErrorState onRetry={() => mutate()} />;
  if (isLoading || !data) return <LoadingState />;
  return (
    <div className="flex flex-col gap-4">
      <p>{t.contactsIntro}</p>
      {data.length === 0 ? (
        <EmptyState title={t.noContacts} />
      ) : (
        <ul className="flex flex-col border-t-(length:--line) border-border">
          {data.map((c) => (
            <ContactCard
              key={c.id}
              c={c}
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
