/**
 * One „Mów” tap = one listening session. Pure (no React, no window) so the state machine is
 * unit-tested with a fake recognition object.
 *
 * Seniors speak slowly and pause mid-sentence; Edge and Chrome end recognition on their own
 * after a short silence or a network hiccup. So the session:
 * - runs recognition with `continuous` + `interimResults`;
 * - when the browser ends it while we still want to listen, starts a fresh one and keeps the
 *   text collected so far (at most MAX_RESTARTS in a row without hearing anything new);
 * - stops after SILENCE_MS without a new result once something was heard, or when the person
 *   taps stop. It never submits anything: `onFinal` only hands the text to the field.
 */

/** Silence after the last recognised words that ends listening. */
export const SILENCE_MS = 2500;
/** Automatic restarts in a row without new words before giving up. */
export const MAX_RESTARTS = 3;
/** After asking the browser to stop, finish anyway if it never sends `end`. */
const END_GRACE_MS = 2000;

// Minimal typings: SpeechRecognition is not in every TS DOM lib, and Chrome/Safari prefix it.
export interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
export interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
export interface Recognition {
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

/**
 * Why listening stopped without text. UI maps these to plain Polish in lib/copy/pl.ts:
 * denied = microphone blocked, no_speech = nothing heard, network = recognition service
 * unreachable (Chrome and Edge send audio to a server), other = anything else.
 */
export type SpeechInputError = "denied" | "no_speech" | "network" | "other";

/** Errors that no restart can fix. */
const FATAL: Record<string, SpeechInputError> = {
  "not-allowed": "denied",
  "service-not-allowed": "denied",
  "audio-capture": "other",
  "language-not-supported": "other",
};

export interface ListenCallbacks {
  /** Text heard so far (final) and the words being recognised right now (interim). */
  onText: (finalText: string, interim: string) => void;
  onListening: (listening: boolean) => void;
  onError: (error: SpeechInputError) => void;
  /** Once, when listening ends with some text (not after cancel()). */
  onFinal: (text: string) => void;
}

export interface ListenSession {
  /** The person tapped stop: finish with what was heard. */
  stop(): void;
  /** Drop everything, no onFinal. */
  cancel(): void;
}

function join(a: string, b: string): string {
  return [a.trim(), b.trim()].filter(Boolean).join(" ");
}

export function startListening(
  create: () => Recognition,
  lang: string,
  cb: ListenCallbacks,
): ListenSession {
  let wanted = true; // we still intend to listen
  let cancelled = false;
  let finished = false;
  let collected = ""; // text from recognitions that already ended
  let sessionFinal = "";
  let interim = "";
  let restarts = 0;
  let lastError: SpeechInputError | null = null;
  let fatal: SpeechInputError | null = null;
  let silence: ReturnType<typeof setTimeout> | null = null;
  let rec: Recognition | null = null;

  const text = () => join(collected, sessionFinal);

  const clearSilence = () => {
    if (silence) clearTimeout(silence);
    silence = null;
  };

  /** Ask the browser to stop; `end` then calls finish(). */
  const stopNow = () => {
    wanted = false;
    clearSilence();
    if (!rec) return finish();
    rec.stop();
    silence = setTimeout(finish, END_GRACE_MS);
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    wanted = false;
    clearSilence();
    rec = null;
    collected = join(collected, join(sessionFinal, interim));
    sessionFinal = "";
    interim = "";
    const all = collected;
    cb.onText(all, "");
    cb.onListening(false);
    if (cancelled) return;
    if (fatal) cb.onError(fatal);
    else if (!all && lastError) cb.onError(lastError);
    if (all) cb.onFinal(all);
  };

  const run = (): boolean => {
    const r = create();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    sessionFinal = "";
    interim = "";

    r.onresult = (e) => {
      if (r !== rec) return;
      let fin = "";
      let mid = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) fin = join(fin, res[0].transcript);
        else mid = join(mid, res[0].transcript);
      }
      sessionFinal = fin;
      interim = mid;
      if ((fin || mid) && wanted) {
        restarts = 0;
        lastError = null;
        clearSilence();
        silence = setTimeout(stopNow, SILENCE_MS);
      }
      cb.onText(text(), interim);
    };

    r.onerror = (e) => {
      if (r !== rec) return;
      // „aborted” we did not ask for = another recognition took the microphone (one at a time
      // per browser). Restarting would take it back and the two would loop; finish instead.
      if (e.error === "aborted") {
        wanted = false;
        return;
      }
      if (FATAL[e.error]) {
        fatal = FATAL[e.error];
        wanted = false;
        return;
      }
      lastError =
        e.error === "no-speech" ? "no_speech" : e.error === "network" ? "network" : "other";
    };

    r.onend = () => {
      if (r !== rec) return;
      // Words still „in flight” when the browser cut us off are kept as heard.
      collected = join(collected, join(sessionFinal, interim));
      sessionFinal = "";
      interim = "";
      if (wanted && restarts < MAX_RESTARTS) {
        restarts++;
        if (run()) return;
      }
      if (wanted && !text() && !lastError) lastError = "no_speech";
      finish();
    };

    rec = r;
    try {
      r.start();
      return true;
    } catch {
      rec = null;
      lastError = lastError ?? "other";
      return false;
    }
  };

  if (run()) {
    cb.onListening(true);
  } else {
    finish();
  }

  return {
    stop() {
      if (!finished) stopNow();
    },
    cancel() {
      if (finished) return;
      cancelled = true;
      wanted = false;
      const r = rec;
      finish();
      r?.abort();
    },
  };
}
