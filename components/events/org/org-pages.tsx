"use client";

import { use } from "react";
import { useSearchParams } from "next/navigation";
import { pl } from "@/lib/copy/pl";

import { OrgContacts } from "./org-contacts";
import { OrgEditEvent, OrgNewEvent } from "./org-event-form";
import { OrgEvents } from "./org-events";
import { OrgProposals } from "./org-proposals";
import { OrgReports } from "./org-reports";
import { OrgShell } from "./org-shell";

const t = pl.events.org;

export function OrgEventsPage() {
  return <OrgShell section="events">{(org, many) => <OrgEvents org={org} many={many} />}</OrgShell>;
}

export function OrgProposalsPage() {
  return (
    <OrgShell section="proposals">{(org, many) => <OrgProposals org={org} many={many} />}</OrgShell>
  );
}

export function OrgContactsPage() {
  return <OrgShell section="contacts">{(org) => <OrgContacts org={org} />}</OrgShell>;
}

export function OrgReportsPage() {
  return <OrgShell section="reports">{(org) => <OrgReports org={org} />}</OrgShell>;
}

export function OrgNewEventPage() {
  const proposalId = useSearchParams().get("propozycja");
  return (
    <OrgShell
      section={null}
      title={proposalId ? t.fromProposalTitle : t.newTitle}
      back={proposalId ? "/organizacja/propozycje" : "/organizacja"}
    >
      {(org, many) => <OrgNewEvent org={org} many={many} proposalId={proposalId} />}
    </OrgShell>
  );
}

export function OrgEditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <OrgShell section={null} title={t.editTitle} back="/organizacja">
      {(org, many) => <OrgEditEvent org={org} many={many} id={id} />}
    </OrgShell>
  );
}
