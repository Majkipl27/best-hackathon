"use client";

import { useSyncExternalStore } from "react";

import { pickPolishVoice } from "./pick-voice";

/**
 * Speech output (PROJECT.md §8, §12.4): reads questions, suggestions and reminders aloud
 * with a Polish voice. Feature-detected; without speechSynthesis every function is a no-op
 * and `speak()` resolves at once, so callers never branch on support.
 *
 * Browsers only allow speech after a user gesture: call speak() from a click handler
 * (e.g. „Porozmawiajmy”) the first time; later calls work on their own.
 */

export function isSpeechOutputSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Reading pace and pitch for every speak() call: a touch slower than the browser default. */
export const SPEECH_RATE = 0.95;
export const SPEECH_PITCH = 1;

/** Voices load asynchronously in Chrome; wait up to 1 s for them. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      clearTimeout(timer);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(done, 1000);
    synth.addEventListener("voiceschanged", done);
  });
}

// ---- the chosen voice, cached; re-picked whenever the browser's voice list changes ----
let voiceListKey = "";
let chosen: SpeechSynthesisVoice | null = null;
let watching = false;
let lastLogged = "";

function choose(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const key = voices.map((v) => v.voiceURI).join("|");
  if (key === voiceListKey) return chosen;
  voiceListKey = key;
  chosen = pickPolishVoice(voices);
  if (process.env.NODE_ENV !== "production") {
    const line = chosen
      ? `[voice] ${chosen.name} (${chosen.lang}, ${chosen.localService ? "local" : "online"})`
      : `[voice] no Polish voice among ${voices.length}; the browser picks for lang pl-PL`;
    if (line !== lastLogged) console.info((lastLogged = line));
  }
  return chosen;
}

function watchVoices() {
  if (watching) return;
  watching = true;
  const synth = window.speechSynthesis;
  synth.addEventListener("voiceschanged", () => choose(synth.getVoices()));
}

// ---- tiny store so components can show „Wycisz” only while something is being read ----
let speaking = false;
const listeners = new Set<() => void>();
function setSpeaking(v: boolean) {
  if (speaking === v) return;
  speaking = v;
  listeners.forEach((l) => l());
}

export interface SpeakOptions {
  /** 0.1–10; defaults to SPEECH_RATE. */
  rate?: number;
  /** 0–2; defaults to SPEECH_PITCH. */
  pitch?: number;
}

/** Errors that mean the voice itself failed (e.g. an online voice with no network). */
const VOICE_FAILED = new Set([
  "network",
  "synthesis-unavailable",
  "synthesis-failed",
  "voice-unavailable",
]);

/**
 * Read `text` aloud in Polish, replacing whatever is being read now.
 * Resolves when reading ends (or is stopped / unsupported / failed).
 * If an online voice („Google polski”, Microsoft Online) fails before it starts, the same text
 * is read once more with the best local Polish voice.
 */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  if (!isSpeechOutputSupported() || !text.trim()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  watchVoices();
  const voices = await loadVoices();
  const voice = choose(voices);

  const say = (v: SpeechSynthesisVoice | null, fallback: boolean): Promise<void> =>
    new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "pl-PL";
      if (v) u.voice = v;
      u.rate = opts.rate ?? SPEECH_RATE;
      u.pitch = opts.pitch ?? SPEECH_PITCH;
      let started = false;
      const finish = () => {
        setSpeaking(false);
        resolve();
      };
      u.onstart = () => {
        started = true;
        setSpeaking(true);
      };
      u.onend = finish;
      u.onerror = (e) => {
        if (!started && !fallback && v && !v.localService && VOICE_FAILED.has(e.error)) {
          const local = pickPolishVoice(voices.filter((x) => x.localService));
          if (process.env.NODE_ENV !== "production") {
            console.info(
              `[voice] ${v.name} failed (${e.error}); using ${local?.name ?? "default"}`,
            );
          }
          void say(local, true).then(resolve);
          return;
        }
        finish();
      };
      synth.speak(u);
    });

  return say(voice, false);
}

/** „Wycisz”: stop reading now. */
export function stopSpeaking() {
  if (!isSpeechOutputSupported()) return;
  window.speechSynthesis.cancel();
  setSpeaking(false);
}

/** true while something is being read aloud. */
export function useIsSpeaking(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => speaking,
    () => false,
  );
}

/** true when the browser can read aloud (false on the server and in the first render). */
export function useSpeechOutputSupported(): boolean {
  return useSyncExternalStore(
    () => () => {},
    isSpeechOutputSupported,
    () => false,
  );
}
