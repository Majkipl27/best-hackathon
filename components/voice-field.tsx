"use client";

import { useState } from "react";
import { TextAreaField } from "@/components/ui/field";
import { appendText, MicButton } from "@/components/voice";

/**
 * Text box with „Mów” next to it (§12.2: voice next to every text box in Prosty). What is said
 * is added to the text and shows live inside the field while speaking; the field is read-only
 * only for that moment and always editable afterwards. Without speech recognition it is a
 * plain text box.
 */
export function VoiceTextAreaField({
  id,
  label,
  hint,
  error,
  value,
  onChange,
  rows = 4,
  maxLength,
  disabled,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  maxLength?: number;
  disabled?: boolean;
}) {
  const [live, setLive] = useState("");
  return (
    <TextAreaField
      id={id}
      label={label}
      hint={hint}
      error={error ?? undefined}
      rows={rows}
      maxLength={maxLength}
      disabled={disabled}
      value={live ? appendText(value, live) : value}
      readOnly={!!live}
      onChange={(e) => onChange(e.target.value)}
      voice={
        <MicButton
          label={label}
          variant="secondary"
          disabled={disabled}
          showTranscript={false}
          onTranscript={setLive}
          onText={(said) => onChange(appendText(value, said))}
          className="self-start"
        />
      }
    />
  );
}
