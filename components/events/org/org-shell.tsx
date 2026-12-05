"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { cn } from "cn";
import { PageHeader } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { getMyOrgs, getOrgProposals, getOrgReports, getOrgSupportContacts } from "@/lib/api/org";
import { pl } from "@/lib/copy/pl";
import type { OrgMembership } from "@/lib/types";

import { isSignedOut } from "../errors";
import { SignInLink } from "../events-list";

const t = pl.events.org;

export type OrgSection = "events" | "proposals" | "contacts" | "reports";

const SECTIONS: { id: OrgSection; path: string }[] = [
  { id: "events", path: "/organizacja" },
  { id: "proposals", path: "/organizacja/propozycje" },
  { id: "contacts", path: "/organizacja/kontakty" },
  { id: "reports", path: "/organizacja/zgloszenia" },
];

/** Keeps `?org=` in panel links when the person belongs to more than one organization. */
export function orgHref(path: string, org: OrgMembership, many: boolean) {
  return many ? `${path}${path.includes("?") ? "&" : "?"}org=${org.orgId}` : path;
}

export function useCurrentOrg() {
  const params = useSearchParams();
  const orgs = useSWR("/api/org/mine", getMyOrgs);
  const wanted = params.get("org");
  const current = orgs.data?.find((o) => o.orgId === wanted) ?? orgs.data?.[0] ?? null;
  return { ...orgs, current, many: (orgs.data?.length ?? 0) > 1 };
}

function SectionNav({
  org,
  many,
  section,
}: {
  org: OrgMembership;
  many: boolean;
  section: OrgSection;
}) {
  const proposals = useSWR(["/api/org/proposals", org.orgId], () => getOrgProposals(org.orgId));
  const contacts = useSWR(["/api/org/contacts", org.orgId], () => getOrgSupportContacts(org.orgId));
  const reports = useSWR(["/api/org/reports", org.orgId], () => getOrgReports(org.orgId));
  const counts: Record<OrgSection, number> = {
    events: 0,
    proposals: proposals.data?.filter((p) => p.status === "new").length ?? 0,
    contacts: contacts.data?.filter((c) => c.status === "new").length ?? 0,
    reports: reports.data?.filter((r) => !r.reviewedAt).length ?? 0,
  };
  return (
    <nav aria-label={t.nav.label}>
      <ul className="flex flex-wrap gap-2">
        {SECTIONS.map(({ id, path }) => {
          const active = id === section;
          return (
            <li key={id} className="flex-[1_1_10em]">
              <Link
                href={orgHref(path, org, many)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-(--tap) items-center justify-center rounded-(--radius-button) border-2 px-3 py-2 text-center font-bold",
                  active
                    ? "[border-width:3px] border-(--color-on-action-tonal) bg-(--color-action-tonal) text-(--color-on-action-tonal)"
                    : "border-input bg-card hover:bg-muted",
                )}
              >
                {t.nav[id]}
                {t.count(counts[id])}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Panel frame: who I'm acting for (switch when in several orgs), section nav with counts of
 * what's waiting, then the section. Non-members get a plain explanation, no panel.
 */
export function OrgShell({
  section,
  title,
  back,
  children,
}: {
  section: OrgSection | null;
  title?: string;
  back?: string;
  children: (org: OrgMembership, many: boolean) => React.ReactNode;
}) {
  const { data, error, mutate, current, many } = useCurrentOrg();

  if (error) {
    return isSignedOut(error) ? (
      <EmptyState title={pl.events.signInFirst} action={<SignInLink />} />
    ) : (
      <ErrorState onRetry={() => mutate()} />
    );
  }
  if (!data) return <LoadingState />;
  if (!current) {
    return (
      <>
        <PageHeader title={t.title} back="/" />
        <EmptyState title={t.title}>{t.notMember}</EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title={title ?? t.title} back={back ? orgHref(back, current, many) : "/"}>
        {many ? (
          <nav aria-label={t.pickOrg} className="flex flex-wrap gap-2">
            {data.map((o) => (
              <Link
                key={o.orgId}
                href={`?org=${o.orgId}`}
                aria-current={o.orgId === current.orgId ? "true" : undefined}
                className="rounded-(--radius-button) border-2 border-input px-3 py-1 font-bold aria-[current=true]:border-(--color-on-action-tonal) aria-[current=true]:bg-(--color-action-tonal)"
              >
                {o.orgName}
              </Link>
            ))}
          </nav>
        ) : (
          <p className="text-lg font-bold">{current.orgName}</p>
        )}
        {section ? <SectionNav org={current} many={many} section={section} /> : null}
      </PageHeader>
      {children(current, many)}
    </>
  );
}
