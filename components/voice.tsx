"use client";

import { useEffect } from "react";
import { cn } from "cn";
import { Mic, MicOff, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { pl } from "@/lib/copy/pl";
import {
  speak,
  stopSpeaking,
  useIsSpeaking,
  useSpeechInput,
  useSpeechOutputSupported,
  type SpeechInputError,
} from "@/lib/voice";

/**
 * Voice-mode controls (§12.4): big „Mów” / „Powtórz” / „Wycisz” buttons and
 * „Przeczytaj na głos”. Presentational only: speech recognition and synthesis
 * live in lib/voice (AI & voice agent); screens wire them up.
 * Always icon + text (Prosty rule), state via aria-pressed, not colour alone.
 */

export function SpeakButton({
  listening,
  onClick,
  size = "default",
  ...props
}: {
  listening: boolean;
  onClick: () => void;
  size?: "default" | "lg";
} & Omit<React.ComponentProps<typeof Button>, "onClick" | "size" | "variant" | "children">) {
  // Extra props (aria-label, aria-describedby, id…) pass through; an aria-label should
  // start with the visible „Mów” / „Zatrzymaj” (WCAG 2.5.3).
  return (
    <Button
      variant={listening ? "danger" : "primary"}
      size={size}
      aria-pressed={listening}
      onClick={onClick}
      {...props}
    >
      {listening ? <MicOff aria-hidden /> : <Mic aria-hidden />}
      <span>{listening ? pl.voice.stop : pl.voice.speak}</span>
    </Button>
  );
}

/** Pulsing „Słucham…” line for screen readers and sighted users alike. */
export function ListeningIndicator({ listening }: { listening: boolean }) {
  return (
    <p aria-live="polite" className="min-h-[1.5em] font-bold text-primary">
      {listening ? (
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden
            className="size-3 rounded-full bg-(--danger) motion-safe:animate-pulse"
          />
          {pl.voice.listening}
        </span>
      ) : null}
    </p>
  );
}

export function RepeatButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <Button variant="secondary" onClick={onClick} className={className}>
      <RotateCcw aria-hidden />
      <span>{pl.voice.repeat}</span>
    </Button>
  );
}

export function MuteButton({
  muted,
  onClick,
  className,
}: {
  muted: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button variant="secondary" aria-pressed={muted} onClick={onClick} className={className}>
      {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
      <span>{muted ? pl.voice.unmute : pl.voice.mute}</span>
    </Button>
  );
}

export function ReadAloudButton({
  onClick,
  speaking = false,
  className,
}: {
  onClick: () => void;
  speaking?: boolean;
  className?: string;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-pressed={speaking}
      onClick={onClick}
      className={cn("text-primary", className)}
    >
      <Volume2 aria-hidden />
      <span>{pl.voice.readAloud}</span>
    </Button>
  );
}

/** The trio shown under a question in voice mode. */
export function VoiceControls({
  listening,
  muted,
  onSpeak,
  onRepeat,
  onMute,
  className,
}: {
  listening: boolean;
  muted: boolean;
  onSpeak: () => void;
  onRepeat: () => void;
  onMute: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <SpeakButton listening={listening} onClick={onSpeak} size="lg" />
      <div className="flex flex-wrap gap-3 [&>*]:flex-1">
        <RepeatButton onClick={onRepeat} />
        <MuteButton muted={muted} onClick={onMute} />
      </div>
      <ListeningIndicator listening={listening} />
    </div>
  );
}

const MIC_ERRORS: Record<SpeechInputError, string> = {
  denied: pl.voice.micDenied,
  no_speech: pl.voice.didNotHear,
  network: pl.voice.network,
  other: pl.voice.didNotHear,
};

/** The screen for analytics, without ids: „/rozmowy/<uuid>” → „/rozmowy/:id”. */
function screenName(): string {
  return window.location.pathname.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ":id");
}

/** Polish text for a speech-input error (null when there is none). */
export function speechErrorText(error: SpeechInputError | null): string | null {
  return error ? MIC_ERRORS[error] : null;
}

/** Add what was said to what is already typed. */
export const appendText = (current: string, said: string) =>
  current.trim() ? `${current.trimEnd()} ${said}` : said;

/**
 * „Mów” next to a text box (§12.2), wired to lib/voice. One component for every screen:
 * - renders nothing where the browser has no speech recognition (the text box is the fallback);
 * - `onText` gets the final text once the person stops speaking;
 * - `label` = the field's name → accessible name „Mów: Kiedy” (starts with the visible text,
 *   WCAG 2.5.3); without it the name is just „Mów”;
 * - live transcript: shown under the button (default), or handed to `onTranscript` so the
 *   screen can show it inside the field (`showTranscript={false}` then);
 * - while listening and before any words: „Słucham…”; errors in plain Polish from `pl.voice`,
 *   in a polite status line; `aria-pressed` carries the state, not colour alone.
 */
export function MicButton({
  onText,
  label,
  disabled,
  variant = "primary",
  showTranscript = true,
  onTranscript,
  className,
}: {
  onText: (text: string) => void;
  label?: string;
  disabled?: boolean;
  /** "secondary" next to a field whose screen already has a primary action. */
  variant?: "primary" | "secondary";
  showTranscript?: boolean;
  /** Live (not yet final) words, e.g. to show inside the field; "" when listening stops. */
  onTranscript?: (live: string) => void;
  className?: string;
}) {
  const mic = useSpeechInput({
    onFinal: (text) => {
      onTranscript?.("");
      onText(text);
    },
  });
  const live = mic.listening ? mic.transcript : "";
  useEffect(() => {
    onTranscript?.(live);
    // onTranscript is a callback prop; re-running on its identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);
  if (!mic.supported) return null;
  const line = mic.listening
    ? showTranscript
      ? mic.transcript || pl.voice.listening
      : pl.voice.listening
    : speechErrorText(mic.error);
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <Button
        variant={mic.listening ? "danger" : variant}
        aria-pressed={mic.listening}
        aria-label={label && !mic.listening ? pl.voice.micFor(label) : undefined}
        disabled={disabled}
        onClick={() => {
          if (mic.listening) {
            mic.stop();
          } else {
            mic.reset();
            mic.start();
            track("voice_used", { action: "listen", screen: screenName() });
          }
        }}
      >
        {mic.listening ? <MicOff aria-hidden /> : <Mic aria-hidden />}
        <span>{mic.listening ? pl.voice.stop : pl.voice.speak}</span>
      </Button>
      <p
        role="status"
        className={cn(
          "min-h-[1.25em] text-sm",
          mic.error && !mic.listening ? "font-bold text-(--danger)" : "text-muted-foreground",
        )}
      >
        {line}
      </p>
    </div>
  );
}

/** „Przeczytaj na głos” for a fixed text; hidden where speech output is missing. */
export function ReadAloud({ text, className }: { text: string; className?: string }) {
  const supported = useSpeechOutputSupported();
  const speaking = useIsSpeaking();
  if (!supported) return null;
  return (
    <ReadAloudButton
      className={className}
      speaking={speaking}
      onClick={() => {
        if (speaking) return stopSpeaking();
        track("voice_used", { action: "speak", screen: screenName() });
        void speak(text);
      }}
    />
  );
}
