"use client";

import { SpeakButton } from "@/components/voice";
import { TextAreaField } from "@/components/ui/field";
import { pl } from "@/lib/copy/pl";
import { useSpeechInput, type SpeechInputError } from "@/lib/voice";

const VOICE_ERRORS: Record<SpeechInputError, string> = {
  denied: pl.voice.micDenied,
  no_speech: pl.voice.didNotHear,
  network: pl.states.errorBody,
  other: pl.voice.didNotHear,
};

/**
 * Text box with „Mów” next to it (§12.2): what is said is added to the text, the live
 * transcript shows while speaking, and the text always stays editable.
 */
export function VoiceTextField({
  id,
  label,
  hint,
  error,
  value,
  onChange,
  rows = 4,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}) {
  const mic = useSpeechInput({
    onFinal: (text) => onChange(value ? `${value.trimEnd()} ${text}` : text),
  });
  const shown = mic.listening && mic.transcript ? `${value} ${mic.transcript}`.trim() : value;
  const micError = mic.error ? VOICE_ERRORS[mic.error] : null;
  return (
    <TextAreaField
      id={id}
      label={label}
      hint={hint}
      error={error ?? micError}
      rows={rows}
      value={shown}
      readOnly={mic.listening}
      onChange={(e) => onChange(e.target.value)}
      voice={
        mic.supported ? (
          <SpeakButton
            listening={mic.listening}
            onClick={mic.listening ? mic.stop : mic.start}
            className="self-start"
          />
        ) : null
      }
    />
  );
}
