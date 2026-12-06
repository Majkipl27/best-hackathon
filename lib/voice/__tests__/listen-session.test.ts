import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  MAX_RESTARTS,
  SILENCE_MS,
  startListening,
  type Recognition,
  type RecognitionResult,
  type SpeechInputError,
} from "../listen-session";

/** A fake SpeechRecognition the test drives by hand. */
class FakeRecognition implements Recognition {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: Recognition["onresult"] = null;
  onerror: Recognition["onerror"] = null;
  onend: Recognition["onend"] = null;
  started = 0;
  stopped = 0;
  aborted = 0;
  start() {
    this.started++;
  }
  stop() {
    this.stopped++;
  }
  abort() {
    this.aborted++;
  }
  /** The browser recognised words: [text, isFinal] pairs, as the whole results list. */
  hear(...parts: [string, boolean][]) {
    const results: RecognitionResult[] = parts.map(([t, isFinal]) => ({
      isFinal,
      0: { transcript: t },
    }));
    this.onresult?.({ resultIndex: 0, results });
  }
  fail(error: string) {
    this.onerror?.({ error });
  }
  end() {
    this.onend?.();
  }
}

function setup() {
  const recs: FakeRecognition[] = [];
  const log = {
    finals: [] as string[],
    errors: [] as SpeechInputError[],
    listening: [] as boolean[],
    text: "",
    interim: "",
  };
  const session = startListening(
    () => {
      const r = new FakeRecognition();
      recs.push(r);
      return r;
    },
    "pl-PL",
    {
      onText: (f, i) => {
        log.text = f;
        log.interim = i;
      },
      onListening: (on) => log.listening.push(on),
      onError: (e) => log.errors.push(e),
      onFinal: (t) => log.finals.push(t),
    },
  );
  const current = () => recs[recs.length - 1];
  return { session, recs, current, log };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("startListening", () => {
  it("asks for continuous recognition with interim results in Polish", () => {
    const { current, log } = setup();
    expect(current()).toMatchObject({ continuous: true, interimResults: true, lang: "pl-PL" });
    expect(current().started).toBe(1);
    expect(log.listening).toEqual([true]);
  });

  it("browser ends on its own mid-answer: restarts and keeps the words heard so far", () => {
    const { recs, current, log } = setup();
    current().hear(["Potrzebuję pomocy", true]);
    current().end(); // Edge gave up after a short pause
    expect(recs).toHaveLength(2);
    expect(recs[1].started).toBe(1);
    expect(log.listening).toEqual([true]); // still listening, no flicker
    expect(log.finals).toEqual([]);
    current().hear(["z zakupami w sobotę", true]);
    expect(log.text).toBe("Potrzebuję pomocy z zakupami w sobotę");
  });

  it("no-speech and network errors restart instead of ending", () => {
    const { recs, current, log } = setup();
    current().hear(["Dzień dobry", true]);
    current().fail("network");
    current().end();
    current().fail("no-speech");
    current().end();
    expect(recs).toHaveLength(3);
    expect(log.errors).toEqual([]);
    expect(log.text).toBe("Dzień dobry");
  });

  it("silence after the last words stops listening and hands over the text once", () => {
    const { recs, current, log } = setup();
    current().hear(["Proszę o pomoc", false]);
    vi.advanceTimersByTime(SILENCE_MS - 100);
    current().hear(["Proszę o pomoc z telefonem", true]); // a pause shorter than the limit
    vi.advanceTimersByTime(SILENCE_MS - 100);
    expect(current().stopped).toBe(0);
    vi.advanceTimersByTime(200);
    expect(current().stopped).toBe(1);
    current().end();
    expect(recs).toHaveLength(1); // no restart after our own stop
    expect(log.listening).toEqual([true, false]);
    expect(log.finals).toEqual(["Proszę o pomoc z telefonem"]);
  });

  it("before any words there is no silence limit: it waits for the senior", () => {
    const { current } = setup();
    vi.advanceTimersByTime(SILENCE_MS * 4);
    expect(current().stopped).toBe(0);
  });

  it("user taps stop: no restart, the text goes to the field, nothing is submitted", () => {
    const { session, recs, current, log } = setup();
    current().hear(["Szukam kogoś do spaceru", true]);
    session.stop();
    expect(current().stopped).toBe(1);
    current().end();
    expect(recs).toHaveLength(1);
    expect(log.finals).toEqual(["Szukam kogoś do spaceru"]);
    expect(log.listening).toEqual([true, false]);
  });

  it("words still being recognised when the browser cuts off are kept", () => {
    const { session, current, log } = setup();
    current().hear(["Mam kłopot z", false]);
    session.stop();
    current().end();
    expect(log.finals).toEqual(["Mam kłopot z"]);
  });

  it("stop finishes even if the browser never sends end", () => {
    const { session, log } = setup();
    session.stop();
    vi.advanceTimersByTime(5000);
    expect(log.listening).toEqual([true, false]);
  });

  it("caps restarts when nothing is heard, then says it heard nothing", () => {
    const { recs, current, log } = setup();
    for (let i = 0; i <= MAX_RESTARTS; i++) {
      current().fail("no-speech");
      current().end();
    }
    expect(recs).toHaveLength(MAX_RESTARTS + 1);
    expect(log.listening).toEqual([true, false]);
    expect(log.errors).toEqual(["no_speech"]);
    expect(log.finals).toEqual([]);
  });

  it("repeated network failures end with the network error", () => {
    const { current, log } = setup();
    for (let i = 0; i <= MAX_RESTARTS; i++) {
      current().fail("network");
      current().end();
    }
    expect(log.errors).toEqual(["network"]);
  });

  it("new words reset the restart budget", () => {
    const { recs, current } = setup();
    for (let i = 0; i < 10; i++) {
      current().hear([`słowo ${i}`, true]);
      current().end();
    }
    expect(recs).toHaveLength(11);
  });

  it("a blocked microphone ends at once without restarting", () => {
    const { recs, current, log } = setup();
    current().fail("not-allowed");
    current().end();
    expect(recs).toHaveLength(1);
    expect(log.errors).toEqual(["denied"]);
  });

  it("aborted is not an error", () => {
    const { session, current, log } = setup();
    current().hear(["Tak", true]);
    current().fail("aborted");
    session.stop();
    current().end();
    expect(log.errors).toEqual([]);
    expect(log.finals).toEqual(["Tak"]);
  });

  it("another recognition takes the mic (aborted): finish with the text, no restart loop", () => {
    const { recs, current, log } = setup();
    current().hear(["Pomoc przy", true]);
    current().fail("aborted");
    current().end();
    expect(recs).toHaveLength(1);
    expect(log.errors).toEqual([]);
    expect(log.finals).toEqual(["Pomoc przy"]);
  });

  it("cancel drops the text and never calls onFinal", () => {
    const { session, current, log } = setup();
    current().hear(["coś", true]);
    session.cancel();
    expect(current().aborted).toBe(1);
    current().end();
    expect(log.finals).toEqual([]);
    expect(log.listening).toEqual([true, false]);
  });

  it("start throwing reports an error and does not hang in listening", () => {
    const recs: FakeRecognition[] = [];
    const errors: SpeechInputError[] = [];
    const listening: boolean[] = [];
    startListening(
      () => {
        const r = new FakeRecognition();
        r.start = () => {
          throw new Error("InvalidStateError");
        };
        recs.push(r);
        return r;
      },
      "pl-PL",
      {
        onText: () => {},
        onListening: (on) => listening.push(on),
        onError: (e) => errors.push(e),
        onFinal: () => {},
      },
    );
    expect(listening).toEqual([false]);
    expect(errors).toEqual(["other"]);
  });
});
