"use client";

import { Mic, MicOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { pl } from "@/lib/copy/pl";
import { useSpeechInput, type SpeechInputError } from "@/lib/voice";

export function speechErrorText(error: SpeechInputError | null): string | null {
  if (!error) return null;
  if (error === "denied") return pl.voice.micDenied;
  if (error === "no_speech") return pl.voice.didNotHear;
  return pl.voice.network;
}

/**
 * „Mów” next to a text box (§12.2: voice next to every text box in Prosty). Appends what was
 * said to the field; renders nothing where the browser can't recognise speech.
 */
export function FieldMic({
  onText,
  label,
  disabled,
}: {
  onText: (text: string) => void;
  /** Field name for screen readers: „Mów: Kiedy”. */
  label: string;
  disabled?: boolean;
}) {
  const mic = useSpeechInput({ onFinal: onText });
  if (!mic.supported) return null;
  return (
    <div className="flex flex-col gap-1">
      <Button
        variant={mic.listening ? "danger" : "secondary"}
        aria-pressed={mic.listening}
        aria-label={mic.listening ? pl.voice.stop : pl.voice.micFor(label)}
        onClick={mic.listening ? mic.stop : mic.start}
        disabled={disabled}
      >
        {mic.listening ? <MicOff aria-hidden /> : <Mic aria-hidden />}
        <span>{mic.listening ? pl.voice.stop : pl.voice.speak}</span>
      </Button>
      {mic.error ? (
        <p role="status" className="text-sm font-bold text-(--danger)">
          {speechErrorText(mic.error)}
        </p>
      ) : null}
    </div>
  );
}

export const appendText = (current: string, said: string) =>
  current.trim() ? `${current.trimEnd()} ${said}` : said;
