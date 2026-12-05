"use client";

import * as React from "react";
import Link from "next/link";
import useSWR from "swr";
import { History } from "lucide-react";
import { CategoryIcon } from "@/components/category";
import { ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { CheckboxChoice, RadioChoice, Switch } from "@/components/ui/choice";
import {
  getCategories,
  getMe,
  getVolunteerSettings,
  saveVolunteerSettings,
  updateMe,
} from "@/lib/api/account";
import { pl } from "@/lib/copy/pl";
import type { HelpCategory, SuggestFrequency, VolunteerSettings } from "@/lib/types";

/**
 * Profil → Pomagam (§5.1): what, when, how far and how often a volunteer wants to help.
 * Explicit „Zapisz ustawienia” (no autosave), so nothing changes behind the person's back.
 */

type AvailabilityKey = keyof VolunteerSettings["availability"];
const AVAILABILITY: AvailabilityKey[] = ["morning", "afternoon", "evening", "weekend"];
const FREQUENCIES: SuggestFrequency[] = ["daily", "few_weekly", "urgent_only"];
const DISTANCES = [1, 2, 3, 5, 10];

const SETTINGS_KEY = "/api/me/volunteer-settings";

export function VolunteerSettingsForm() {
  const settings = useSWR(SETTINGS_KEY, getVolunteerSettings);
  const categories = useSWR("/api/categories", getCategories);
  const me = useSWR("/api/me", getMe);

  if (settings.error || categories.error || me.error) {
    return (
      <ErrorState
        onRetry={() => {
          void settings.mutate();
          void categories.mutate();
          void me.mutate();
        }}
      />
    );
  }
  if (!settings.data || !categories.data || !me.data) return <LoadingState variant="form" />;

  return (
    <SettingsForm
      initial={settings.data}
      initialCanHelp={me.data.canHelp}
      categories={categories.data}
      onSaved={(s, canHelp) => {
        void settings.mutate(s, { revalidate: false });
        void me.mutate(me.data && { ...me.data, canHelp }, { revalidate: false });
      }}
    />
  );
}

type Status = "idle" | "saving" | "saved" | "error";

function SettingsForm({
  initial,
  initialCanHelp,
  categories,
  onSaved,
}: {
  initial: VolunteerSettings;
  initialCanHelp: boolean;
  categories: HelpCategory[];
  onSaved: (s: VolunteerSettings, canHelp: boolean) => void;
}) {
  const t = pl.history;
  const o = pl.onboarding;
  const [draft, setDraft] = React.useState(initial);
  const [canHelp, setCanHelp] = React.useState(initialCanHelp);
  const [baseline, setBaseline] = React.useState(() => snapshot(initial, initialCanHelp));
  const [status, setStatus] = React.useState<Status>("idle");
  const [categoriesError, setCategoriesError] = React.useState(false);
  const categoriesRef = React.useRef<HTMLDivElement>(null);

  const dirty = snapshot(draft, canHelp) !== baseline;

  const change = (patch: Partial<VolunteerSettings>) => {
    setDraft((d) => ({ ...d, ...patch }));
    if (status !== "saving") setStatus("idle");
    if (patch.categoryIds?.length) setCategoriesError(false);
  };

  const distances = [...new Set([...DISTANCES, draft.maxDistanceKm])].sort((a, b) => a - b);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (canHelp && draft.categoryIds.length === 0) {
      setCategoriesError(true);
      categoriesRef.current?.querySelector("input")?.focus();
      return;
    }
    setStatus("saving");
    try {
      const saved = await saveVolunteerSettings(draft);
      if (canHelp !== initialCanHelp) await updateMe({ canHelp });
      setDraft(saved);
      setBaseline(snapshot(saved, canHelp));
      onSaved(saved, canHelp);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      <Switch
        id="vol-can-help"
        label={t.canHelp}
        hint={t.canHelpHint}
        checked={canHelp}
        onChange={(v) => {
          setCanHelp(v);
          if (!v) setCategoriesError(false);
          if (status !== "saving") setStatus("idle");
        }}
      />

      <div ref={categoriesRef} className="flex flex-col gap-2">
        <CheckboxChoice<number>
          name="vol-categories"
          legend={
            <>
              {o.volunteerTitle}{" "}
              <span className="block text-sm font-normal text-muted-foreground">
                {o.volunteerCategoriesHint}
              </span>
            </>
          }
          values={draft.categoryIds}
          onChange={(ids) => change({ categoryIds: ids })}
          options={categories.map((c) => ({
            value: c.id,
            label: c.namePl,
            icon: <CategoryIcon icon={c.icon} />,
          }))}
        />
        {categoriesError ? (
          <p role="alert" className="font-bold text-(--danger)">
            {t.categoriesError}
          </p>
        ) : null}
      </div>

      <CheckboxChoice<AvailabilityKey>
        name="vol-availability"
        legend={
          <>
            {o.availabilityTitle}{" "}
            <span className="block text-sm font-normal text-muted-foreground">
              {t.availabilityHint}
            </span>
          </>
        }
        values={AVAILABILITY.filter((k) => draft.availability[k])}
        onChange={(keys) =>
          change({
            availability: Object.fromEntries(
              AVAILABILITY.map((k) => [k, keys.includes(k)]),
            ) as VolunteerSettings["availability"],
          })
        }
        options={AVAILABILITY.map((k) => ({ value: k, label: o.availability[k] }))}
      />

      <RadioChoice<number>
        name="vol-distance"
        layout="segmented"
        legend={
          <>
            {o.distanceTitle}{" "}
            <span className="block text-sm font-normal text-muted-foreground">
              {t.distanceHint}
            </span>
          </>
        }
        value={draft.maxDistanceKm}
        onChange={(km) => change({ maxDistanceKm: km })}
        options={distances.map((km) => ({
          value: km,
          label: <span className="whitespace-nowrap">{o.distanceKm(km)}</span>,
        }))}
      />

      <RadioChoice<SuggestFrequency>
        name="vol-frequency"
        layout="stack"
        legend={o.frequencyTitle}
        value={draft.suggestFrequency}
        onChange={(f) => change({ suggestFrequency: f })}
        options={FREQUENCIES.map((f) => ({
          value: f,
          label: o.frequency[f],
          hint: t.frequencyHints[f],
        }))}
      />

      <div className="flex flex-col gap-4">
        <Switch
          id="vol-urgent"
          label={o.acceptsUrgent}
          hint={t.acceptsUrgentHint}
          checked={draft.acceptsUrgent}
          onChange={(v) => change({ acceptsUrgent: v })}
        />
        <Switch
          id="vol-phone"
          label={o.acceptsPhoneHelp}
          hint={t.acceptsPhoneHelpHint}
          checked={draft.acceptsPhoneHelp}
          onChange={(v) => change({ acceptsPhoneHelp: v })}
        />
      </div>

      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" disabled={status === "saving"}>
          {status === "saving" ? t.saving : t.save}
        </Button>
        <StatusMessage>
          {status === "saved" ? t.saved : dirty && status !== "error" ? t.unsaved : null}
        </StatusMessage>
        {status === "error" ? (
          <p role="alert" className="font-bold text-(--danger)">
            {t.saveError}
          </p>
        ) : null}
        <Button asChild variant="secondary">
          <Link href="/historia">
            <History aria-hidden />
            <span>{t.historyLink}</span>
          </Link>
        </Button>
      </div>
    </form>
  );
}

function snapshot(s: VolunteerSettings, canHelp: boolean) {
  return JSON.stringify({ ...s, categoryIds: [...s.categoryIds].sort((a, b) => a - b), canHelp });
}
