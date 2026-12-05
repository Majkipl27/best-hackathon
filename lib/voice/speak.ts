"use client";

import { useSyncExternalStore } from "react";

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

function polishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const pl = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("pl"));
  // Prefer local (offline, no lag) and the better-sounding named voices when present.
  return (
    pl.find((v) => /zosia|paulina|ewa|google/i.test(v.name) && v.localService) ??
    pl.find((v) => v.localService) ??
    pl[0] ??
    null
  );
}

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

// ---- tiny store so components can show „Wycisz” only while something is being read ----
let speaking = false;
const listeners = new Set<() => void>();
function setSpeaking(v: boolean) {
  if (speaking === v) return;
  speaking = v;
  listeners.forEach((l) => l());
}

export interface SpeakOptions {
  /** 0.1–10; slightly slower than default reads better for seniors. */
  rate?: number;
  pitch?: number;
}

/**
 * Read `text` aloud in Polish, replacing whatever is being read now.
 * Resolves when reading ends (or is stopped / unsupported / failed).
 */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  if (!isSpeechOutputSupported() || !text.trim()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = await loadVoices();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "pl-PL";
    const voice = polishVoice(voices);
    if (voice) u.voice = voice;
    u.rate = opts.rate ?? 0.92;
    u.pitch = opts.pitch ?? 1;
    const finish = () => {
      setSpeaking(false);
      resolve();
    };
    u.onstart = () => setSpeaking(true);
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
  });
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
