"use client";

import { useId, useState } from "react";

import { CategoryIcon } from "@/components/category";
import { Button } from "@/components/ui/button";
import { CheckboxChoice, RadioChoice } from "@/components/ui/choice";
import { TextAreaField, TextField } from "@/components/ui/field";
import { appendText, MicButton } from "@/components/voice";
import { HELP_MODES, URGENCIES } from "@/lib/contracts";
import { pl } from "@/lib/copy/pl";
import type { HelpMode, SuggestedAnnouncement, Urgency } from "@/lib/types";

import { useCategories } from "./hooks";

type Errors = Partial<Record<"title" | "whenText" | "mode", string>>;

function validate(d: SuggestedAnnouncement): Errors {
  const e: Errors = {};
  if (!d.title.trim()) e.title = pl.announcement.titleRequired;
  if (!d.whenText.trim()) e.whenText = pl.announcement.whenRequired;
  if (d.mode.length === 0) e.mode = pl.announcement.modeRequired;
  return e;
}

/** „Zmień”: every field of a suggested or parsed announcement, with „Mów” next to text boxes. */
export function AnnouncementEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: SuggestedAnnouncement;
  onSave: (a: SuggestedAnnouncement) => void;
  onCancel: () => void;
}) {
  const uid = useId();
  const { data: categories } = useCategories();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof SuggestedAnnouncement>(k: K, v: SuggestedAnnouncement[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  return (
    <form
      noValidate
      className="flex flex-col gap-(--gap)"
      onSubmit={(e) => {
        e.preventDefault();
        const errs = validate(draft);
        setErrors(errs);
        if (Object.keys(errs).length === 0) {
          onSave({ ...draft, title: draft.title.trim(), whenText: draft.whenText.trim() });
        }
      }}
    >
      {categories ? (
        <RadioChoice
          name={`${uid}-category`}
          legend={pl.announcement.fieldCategory}
          layout="stack"
          className="hyphens-auto"
          value={draft.categorySlug}
          onChange={(v) => set("categorySlug", v)}
          options={categories.map((c) => ({
            value: c.slug,
            label: c.namePl,
            icon: <CategoryIcon icon={c.icon} />,
          }))}
        />
      ) : null}
      <TextField
        id={`${uid}-title`}
        label={pl.announcement.fieldTitle}
        value={draft.title}
        maxLength={120}
        onChange={(e) => set("title", e.target.value)}
        error={errors.title}
        voice={
          <MicButton
            variant="secondary"
            label={pl.announcement.fieldTitle}
            onText={(t) => set("title", appendText(draft.title, t))}
          />
        }
      />
      <TextAreaField
        id={`${uid}-description`}
        label={pl.announcement.fieldDescription}
        hint={pl.common.optional}
        value={draft.description}
        maxLength={1000}
        onChange={(e) => set("description", e.target.value)}
        voice={
          <MicButton
            variant="secondary"
            label={pl.announcement.fieldDescription}
            onText={(t) => set("description", appendText(draft.description, t))}
          />
        }
      />
      <TextField
        id={`${uid}-when`}
        label={pl.announcement.fieldWhen}
        value={draft.whenText}
        maxLength={200}
        onChange={(e) => set("whenText", e.target.value)}
        error={errors.whenText}
        voice={
          <MicButton
            variant="secondary"
            label={pl.announcement.fieldWhen}
            onText={(t) => set("whenText", appendText(draft.whenText, t))}
          />
        }
      />
      <div className="flex flex-col gap-2">
        <CheckboxChoice<HelpMode>
          name={`${uid}-mode`}
          legend={pl.announcement.fieldMode}
          values={draft.mode}
          onChange={(v) => set("mode", v)}
          options={HELP_MODES.map((m) => ({ value: m, label: pl.announcement.modes[m] }))}
        />
        {errors.mode ? (
          <p className="font-bold text-(--danger)" role="alert">
            {errors.mode}
          </p>
        ) : null}
      </div>
      <RadioChoice<Urgency>
        name={`${uid}-urgency`}
        legend={pl.announcement.fieldUrgency}
        layout="segmented"
        value={draft.urgency}
        onChange={(v) => set("urgency", v)}
        options={URGENCIES.map((u) => ({ value: u, label: pl.announcement.urgency[u] }))}
      />
      <div className="flex flex-wrap gap-3 [&>*]:flex-[1_1_12rem]">
        <Button type="submit">{pl.announcement.saveChanges}</Button>
        <Button variant="secondary" onClick={onCancel}>
          {pl.common.cancel}
        </Button>
      </div>
    </form>
  );
}
