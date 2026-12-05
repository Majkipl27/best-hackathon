"use client";

import { cn } from "cn";
import { Mic, MicOff, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  network: pl.voice.notSupported,
  other: pl.voice.didNotHear,
};

/**
 * „Mów” next to a text box (§12.2), wired to lib/voice. Renders nothing where
 * the browser has no speech recognition, so the text box is always the fallback.
 * `onText` gets the final text; the live transcript shows under the button.
 */
export function MicButton({
  onText,
  className,
}: {
  onText: (text: string) => void;
  className?: string;
}) {
  const mic = useSpeechInput({ onFinal: onText });
  if (!mic.supported) return null;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <SpeakButton
        listening={mic.listening}
        onClick={() => {
          if (mic.listening) {
            mic.stop();
          } else {
            mic.reset();
            mic.start();
          }
        }}
      />
      {mic.listening && mic.transcript ? (
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {mic.transcript}
        </p>
      ) : null}
      {mic.error ? (
        <p role="alert" className="text-sm font-bold text-(--danger)">
          {MIC_ERRORS[mic.error]}
        </p>
      ) : null}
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
      onClick={() => (speaking ? stopSpeaking() : void speak(text))}
    />
  );
}
