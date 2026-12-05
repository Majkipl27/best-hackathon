"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { Save } from "lucide-react";
import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { RadioChoice, Switch } from "@/components/ui/choice";
import { TextAreaField, TextField } from "@/components/ui/field";
import { createOrgEvent, getOrgEvents, getOrgProposals, updateOrgEvent } from "@/lib/api/org";
import { pl } from "@/lib/copy/pl";
import type { EventItem, OrgEvent, OrgEventInput, OrgMembership, OrgProposal } from "@/lib/types";

import { errorText } from "../errors";
import { isoToWarsaw, warsawToIso } from "./time";
import { orgHref } from "./org-shell";

const t = pl.events.org;
type Tri = "yes" | "no" | "unknown";

type Form = {
  title: string;
  description: string;
  placeName: string;
  address: string;
  date: string;
  start: string;
  end: string;
  capacity: string;
  noLimit: boolean;
  category: string;
  volunteersNeeded: string;
  isFree: boolean;
  seniorsTeach: boolean;
  wheelchair: Tri;
  toilet: Tri;
  quietRoom: Tri;
  notes: string;
};

const tri = (v: boolean | undefined): Tri => (v === undefined ? "unknown" : v ? "yes" : "no");
const fromTri = (v: Tri) => (v === "unknown" ? undefined : v === "yes");

function fromEvent(e: OrgEvent): Form {
  const s = isoToWarsaw(e.startsAt);
  return {
    title: e.title,
    description: e.description,
    placeName: e.placeName,
    address: e.address,
    date: s.date,
    start: s.time,
    end: isoToWarsaw(e.endsAt).time,
    capacity: e.capacity == null ? "" : String(e.capacity),
    noLimit: e.capacity == null,
    category: e.category,
    volunteersNeeded: String(e.volunteersNeeded),
    isFree: e.isFree,
    seniorsTeach: e.seniorsTeach,
    wheelchair: tri(e.accessibility.wheelchair),
    toilet: tri(e.accessibility.toilet),
    quietRoom: tri(e.accessibility.quietRoom),
    notes: e.accessibility.notes ?? "",
  };
}

function blank(p?: OrgProposal): Form {
  return {
    title: "",
    description: p?.text ?? "",
    placeName: "",
    address: "",
    date: "",
    start: "10:00",
    end: "12:00",
    capacity: "20",
    noLimit: false,
    category: p?.category ?? "spotkanie",
    volunteersNeeded: "1",
    isFree: true,
    seniorsTeach: p?.canLead ?? false,
    wheelchair: "unknown",
    toilet: "unknown",
    quietRoom: "unknown",
    notes: "",
  };
}

type Errors = Partial<Record<keyof Form, string>>;

function validate(f: Form): { errors: Errors; input?: Omit<OrgEventInput, "fromProposalId"> } {
  const errors: Errors = {};
  for (const k of ["title", "placeName", "address", "date", "start", "end", "category"] as const) {
    if (!f[k].trim()) errors[k] = t.required;
  }
  const startsAt = warsawToIso(f.date, f.start);
  const endsAt = warsawToIso(f.date, f.end);
  if (startsAt && endsAt && endsAt <= startsAt) errors.end = t.endAfterStart;
  const capacity = f.noLimit ? null : Number(f.capacity);
  if (!f.noLimit && (!Number.isInteger(capacity) || (capacity ?? 0) <= 0)) {
    errors.capacity = t.capacityNumber;
  }
  const volunteers = Number(f.volunteersNeeded || "0");
  if (!Number.isInteger(volunteers) || volunteers < 0) errors.volunteersNeeded = t.required;
  if (Object.keys(errors).length || !startsAt || !endsAt) return { errors };
  const accessibility: EventItem["accessibility"] = {};
  const w = fromTri(f.wheelchair);
  const to = fromTri(f.toilet);
  const q = fromTri(f.quietRoom);
  if (w !== undefined) accessibility.wheelchair = w;
  if (to !== undefined) accessibility.toilet = to;
  if (q !== undefined) accessibility.quietRoom = q;
  if (f.notes.trim()) accessibility.notes = f.notes.trim();
  return {
    errors,
    input: {
      title: f.title.trim(),
      description: f.description.trim(),
      placeName: f.placeName.trim(),
      address: f.address.trim(),
      startsAt,
      endsAt,
      capacity,
      category: f.category.trim(),
      accessibility,
      isFree: f.isFree,
      seniorsTeach: f.seniorsTeach,
      volunteersNeeded: volunteers,
    },
  };
}

function TriChoice({
  name,
  legend,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  value: Tri;
  onChange: (v: Tri) => void;
}) {
  return (
    <RadioChoice
      name={name}
      legend={legend}
      layout="segmented"
      value={value}
      onChange={onChange}
      options={[
        { value: "yes", label: t.fYes },
        { value: "no", label: t.fNo },
        { value: "unknown", label: t.fUnknown },
      ]}
    />
  );
}

function EventForm({
  org,
  many,
  initial,
  event,
  proposal,
}: {
  org: OrgMembership;
  many: boolean;
  initial: Form;
  event?: OrgEvent;
  proposal?: OrgProposal;
}) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [f, setF] = useState<Form>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const set =
    <K extends keyof Form>(k: K) =>
    (v: Form[K]) =>
      setF((x) => ({ ...x, [k]: v }));
  const text = (k: keyof Form) => ({
    value: f[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(k)(e.target.value as never),
    error: errors[k],
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { errors, input } = validate(f);
    setErrors(errors);
    setApiError(null);
    setStatus(null);
    if (!input) {
      // Move focus to the first field with an error (WCAG 3.3.1).
      const first = Object.keys(errors)[0];
      requestAnimationFrame(() => document.getElementById(`ev-${first}`)?.focus());
      return;
    }
    setBusy(true);
    try {
      if (event) {
        await updateOrgEvent(org.orgId, event.id, input);
        setStatus(t.saved);
      } else {
        await createOrgEvent(org.orgId, { ...input, fromProposalId: proposal?.id });
        void mutate(["/api/org/proposals", org.orgId]);
        router.push(orgHref("/organizacja?dodano=1", org, many));
      }
      void mutate(["/api/org/events", org.orgId]);
      void mutate("/api/events");
    } catch (err) {
      setApiError(errorText(err, t.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {proposal ? (
        <blockquote className="flex flex-col gap-1 border-l-4 border-(--warm) pl-4">
          <span className="text-sm font-bold">{t.proposalQuote(proposal.seniorFirstName)}</span>
          <span className="break-words whitespace-pre-line">{proposal.text}</span>
        </blockquote>
      ) : null}
      <TextField
        id="ev-title"
        label={t.fTitle}
        hint={t.fTitleHint}
        maxLength={120}
        {...text("title")}
      />
      <TextAreaField
        id="ev-description"
        label={t.fDescription}
        hint={t.fDescriptionHint}
        rows={4}
        maxLength={4000}
        {...text("description")}
      />
      <TextField id="ev-placeName" label={t.fPlace} {...text("placeName")} />
      <TextField
        id="ev-address"
        label={t.fAddress}
        autoComplete="street-address"
        {...text("address")}
      />
      <div className="flex flex-wrap gap-4 [&>*]:flex-[1_1_9em]">
        <TextField id="ev-date" type="date" label={t.fDate} {...text("date")} />
        <TextField id="ev-start" type="time" label={t.fStart} {...text("start")} />
        <TextField id="ev-end" type="time" label={t.fEnd} {...text("end")} />
      </div>
      <div className="flex flex-col gap-3">
        <TextField
          id="ev-capacity"
          type="number"
          inputMode="numeric"
          min={1}
          label={t.fCapacity}
          disabled={f.noLimit}
          {...text("capacity")}
        />
        <Switch id="ev-nolimit" label={t.fNoLimit} checked={f.noLimit} onChange={set("noLimit")} />
      </div>
      <TextField
        id="ev-category"
        label={t.fCategory}
        hint={t.fCategoryHint}
        list="ev-categories"
        {...text("category")}
      />
      <datalist id="ev-categories">
        {["spotkanie", "warsztaty", "kultura", "ruch", "zdrowie", "technologia"].map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <TextField
        id="ev-volunteersNeeded"
        type="number"
        inputMode="numeric"
        min={0}
        label={t.fVolunteers}
        {...text("volunteersNeeded")}
      />
      <Switch id="ev-free" label={t.fFree} checked={f.isFree} onChange={set("isFree")} />
      <Switch
        id="ev-teach"
        label={t.fSeniorsTeach}
        checked={f.seniorsTeach}
        onChange={set("seniorsTeach")}
      />
      <fieldset className="flex flex-col gap-4 rounded-(--radius) border-2 border-border p-4">
        <legend className="px-1 text-lg font-bold">{t.fAccessibility}</legend>
        <TriChoice
          name="ev-wheelchair"
          legend={pl.events.accessibility.wheelchair}
          value={f.wheelchair}
          onChange={set("wheelchair")}
        />
        <TriChoice
          name="ev-toilet"
          legend={pl.events.accessibility.toilet}
          value={f.toilet}
          onChange={set("toilet")}
        />
        <TriChoice
          name="ev-quiet"
          legend={pl.events.accessibility.quietRoom}
          value={f.quietRoom}
          onChange={set("quietRoom")}
        />
        <TextAreaField
          id="ev-notes"
          label={t.fNotes}
          hint={t.fNotesHint}
          rows={2}
          {...text("notes")}
        />
      </fieldset>
      {apiError ? (
        <p role="alert" className="font-bold text-(--danger)">
          {apiError}
        </p>
      ) : null}
      <StatusMessage>{status}</StatusMessage>
      <Button type="submit" size="lg" disabled={busy}>
        <Save aria-hidden />
        {busy ? pl.common.loading : t.save}
      </Button>
    </form>
  );
}

/** New event; `proposalId` pre-fills it from a senior's proposal (accepting the proposal). */
export function OrgNewEvent({
  org,
  many,
  proposalId,
}: {
  org: OrgMembership;
  many: boolean;
  proposalId: string | null;
}) {
  const proposals = useSWR(proposalId ? ["/api/org/proposals", org.orgId] : null, () =>
    getOrgProposals(org.orgId),
  );
  if (proposalId) {
    if (proposals.error) return <ErrorState onRetry={() => proposals.mutate()} />;
    if (!proposals.data) return <LoadingState variant="form" />;
    const p = proposals.data.find((x) => x.id === proposalId && x.status === "new");
    if (!p) return <EmptyState title={t.errors.proposal_handled} />;
    return <EventForm org={org} many={many} initial={blank(p)} proposal={p} />;
  }
  return <EventForm org={org} many={many} initial={blank()} />;
}

export function OrgEditEvent({ org, many, id }: { org: OrgMembership; many: boolean; id: string }) {
  const { data, error, mutate } = useSWR(["/api/org/events", org.orgId], () =>
    getOrgEvents(org.orgId),
  );
  if (error) return <ErrorState onRetry={() => mutate()} />;
  if (!data) return <LoadingState variant="form" />;
  const e = data.find((x) => x.id === id);
  if (!e) return <EmptyState title={pl.events.notFound} />;
  return <EventForm key={e.id} org={org} many={many} initial={fromEvent(e)} event={e} />;
}
