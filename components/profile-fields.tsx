"use client";

import { SelectField, TextField } from "@/components/ui/field";
import { MicButton } from "@/components/voice";
import { GLIWICE_DISTRICTS } from "@/lib/account/districts";
import { pl } from "@/lib/copy/pl";

const DISTRICTS = Object.keys(GLIWICE_DISTRICTS)
  .sort((a, b) => a.localeCompare(b, "pl"))
  .map((d) => ({ value: d, label: d }));

/** „Halina.” / „mam na imię halina” → „Halina” (voice answers come as sentences). */
export function cleanName(text: string): string {
  const t = text
    .trim()
    .replace(/^(mam na imię|nazywam się|jestem)\s+/i, "")
    .replace(/[.!?,]+$/, "")
    .split(/\s+/)[0];
  return t ? t.charAt(0).toLocaleUpperCase("pl") + t.slice(1) : "";
}

/** First name with „Mów” (onboarding and profile). Only the first name, never a surname. */
export function NameField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (name: string) => void;
  error?: string;
}) {
  const o = pl.onboarding;
  return (
    <TextField
      id="first-name"
      label={o.nameLabel}
      hint={o.nameHint}
      autoComplete="given-name"
      autoCapitalize="words"
      maxLength={40}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      voice={<MicButton variant="secondary" onText={(t) => onChange(cleanName(t))} />}
    />
  );
}

/** District of Gliwice from the fixed list (never an address). */
export function DistrictField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (district: string) => void;
  error?: string;
}) {
  const o = pl.onboarding;
  return (
    <SelectField
      id="district"
      label={o.districtLabel}
      hint={o.districtHint}
      placeholder={o.districtPlaceholder}
      options={DISTRICTS}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
    />
  );
}
