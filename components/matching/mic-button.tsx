"use client";

import { SpeakButton } from "@/components/voice";
import { pl } from "@/lib/copy/pl";
import { useSpeechInput } from "@/lib/voice";

/**
 * „Mów” next to a text box (§12.2): what the person says is added to the field,
 * which stays editable. Renders nothing where the browser can't recognise speech.
 */
export function MicButton({
  onText,
  disabled,
}: {
  onText: (text: string) => void;
  disabled?: boolean;
}) {
  const mic = useSpeechInput({ onFinal: onText });
  if (!mic.supported) return null;
  return (
    <div className="flex flex-col gap-1">
      <SpeakButton
        listening={mic.listening}
        onClick={mic.listening ? mic.stop : mic.start}
        disabled={disabled}
      />
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {mic.listening
          ? mic.transcript || pl.voice.listening
          : mic.error === "denied"
            ? pl.voice.micDenied
            : mic.error === "no_speech"
              ? pl.voice.didNotHear
              : null}
      </p>
    </div>
  );
}

/** Join spoken text onto what's already typed. */
export const appendText = (current: string, spoken: string) =>
  current.trim() ? `${current.trim()} ${spoken}` : spoken;
