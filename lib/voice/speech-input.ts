"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { stopSpeaking } from "./speak";

/**
 * Speech input (PROJECT.md §8, §12.4): the big „Mów” button. Web Speech API
 * SpeechRecognition in pl-PL. Feature-detected: when `supported` is false, hide the „Mów”
 * button and keep the text box (typing is always possible). The transcript stays editable:
 * put it into the text box and let the senior fix it before sending.
 */

// Minimal typings: SpeechRecognition is not in every TS DOM lib, and Chrome/Safari prefix it.
interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechInputSupported(): boolean {
  return recognitionCtor() !== null;
}

/**
 * Why listening stopped without text. UI maps these to plain Polish in lib/copy/pl.ts:
 * denied = microphone blocked, no_speech = nothing heard, network = recognition service
 * unreachable (Chrome sends audio to its server), other = anything else.
 */
export type SpeechInputError = "denied" | "no_speech" | "network" | "other";

function mapError(code: string): SpeechInputError | null {
  if (code === "aborted") return null;
  if (code === "not-allowed" || code === "service-not-allowed") return "denied";
  if (code === "no-speech") return "no_speech";
  if (code === "network") return "network";
  return "other";
}

export interface UseSpeechInputOptions {
  lang?: string;
  /** Called once with the final text when the senior stops speaking. */
  onFinal?: (text: string) => void;
}

export interface SpeechInput {
  /** false on the server, in the first render and in browsers without recognition. */
  supported: boolean;
  listening: boolean;
  /** Final text so far plus what is being recognised right now (show it live). */
  transcript: string;
  error: SpeechInputError | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

export function useSpeechInput({
  lang = "pl-PL",
  onFinal,
}: UseSpeechInputOptions = {}): SpeechInput {
  const supported = useSyncExternalStore(
    () => () => {},
    isSpeechInputSupported,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<SpeechInputError | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef("");
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => () => recRef.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || recRef.current) return;
    stopSpeaking(); // don't let the app hear itself reading the question
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false; // one answer per tap; ends after a pause
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    finalRef.current = "";
    setFinalText("");
    setInterim("");
    setError(null);

    rec.onresult = (e) => {
      let fin = "";
      let mid = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript;
        else mid += r[0].transcript;
      }
      finalRef.current = fin.trim();
      setFinalText(finalRef.current);
      setInterim(mid.trim());
    };
    rec.onerror = (e) => setError(mapError(e.error));
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      setInterim("");
      if (finalRef.current) onFinalRef.current?.(finalRef.current);
    };

    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recRef.current = null;
      setError("other");
    }
  }, [lang]);

  const stop = useCallback(() => recRef.current?.stop(), []);

  const reset = useCallback(() => {
    recRef.current?.abort();
    finalRef.current = "";
    setFinalText("");
    setInterim("");
    setError(null);
  }, []);

  return {
    supported,
    listening,
    transcript: [finalText, interim].filter(Boolean).join(" "),
    error,
    start,
    stop,
    reset,
  };
}
