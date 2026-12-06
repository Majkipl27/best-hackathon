"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  startListening,
  type ListenSession,
  type Recognition,
  type SpeechInputError,
} from "./listen-session";
import { stopSpeaking } from "./speak";

/**
 * Speech input (PROJECT.md §8, §12.4): the big „Mów” button. Web Speech API
 * SpeechRecognition in pl-PL. Feature-detected: when `supported` is false, hide the „Mów”
 * button and keep the text box (typing is always possible). The transcript stays editable:
 * put it into the text box and let the senior fix it before sending.
 */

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

export type { SpeechInputError };

export interface UseSpeechInputOptions {
  lang?: string;
  /**
   * Called once with everything heard, when the senior taps stop or after a pause
   * (SILENCE_MS). Never submits on its own: callers put the text into the field.
   */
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
  const sessionRef = useRef<ListenSession | null>(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => () => sessionRef.current?.cancel(), []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || sessionRef.current) return;
    stopSpeaking(); // don't let the app hear itself reading the question
    setFinalText("");
    setInterim("");
    setError(null);
    let session: ListenSession | null = null;
    let ended = false; // start can fail synchronously, before `session` is assigned
    session = startListening(() => new Ctor(), lang, {
      onText: (fin, mid) => {
        setFinalText(fin);
        setInterim(mid);
      },
      onListening: (on) => {
        setListening(on);
        if (on) return;
        ended = true;
        if (sessionRef.current === session) sessionRef.current = null;
      },
      onError: setError,
      onFinal: (text) => onFinalRef.current?.(text),
    });
    if (!ended) sessionRef.current = session;
  }, [lang]);

  const stop = useCallback(() => sessionRef.current?.stop(), []);

  const reset = useCallback(() => {
    sessionRef.current?.cancel();
    sessionRef.current = null;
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
