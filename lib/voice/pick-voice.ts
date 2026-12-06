/**
 * Picks the best-sounding Polish voice the browser offers. Pure: no window, no DOM, so it
 * runs in unit tests with fake voice lists.
 *
 * What each browser exposes (checked by hand, names vary by OS language):
 * - Edge: „Microsoft Zofia Online (Natural) - Polish (Poland)” (+ Marek, Agnieszka), network.
 * - Chrome: „Google polski”, network; plus the OS voices.
 * - Safari / macOS / iOS: „Zosia”, „Ewa”, „Krzysztof”; once downloaded in System Settings
 *   also „Zosia (Premium)” / „Ewa (Enhanced)” (voiceURI `com.apple.voice.premium.pl-PL.Zosia`).
 * - Windows Chrome/Firefox: „Microsoft Paulina - Polish (Poland)”, local, older.
 */

/** The fields we read; real SpeechSynthesisVoice objects satisfy it. */
export type VoiceInfo = Pick<
  SpeechSynthesisVoice,
  "name" | "lang" | "voiceURI" | "localService" | "default"
>;

function normLang(lang: string): string {
  return lang.toLowerCase().replace("_", "-");
}

export function isPolish(v: VoiceInfo): boolean {
  return normLang(v.lang).startsWith("pl");
}

const MS_NATURAL = ["zofia", "marek", "agnieszka"];
const APPLE_NAMED = ["zosia", "ewa", "krzysztof"];

/**
 * Rank of a Polish voice, lower is better. Name checks are case-insensitive substrings;
 * Apple quality tiers are also read from voiceURI, which is not translated with the OS.
 */
function rank(v: VoiceInfo): number {
  const name = v.name.toLowerCase();
  const uri = (v.voiceURI ?? "").toLowerCase();

  // 1. Edge: Microsoft neural voices („Online (Natural)”).
  if (name.includes("microsoft") && (name.includes("natural") || name.includes("online"))) {
    const i = MS_NATURAL.findIndex((n) => name.includes(n));
    return 10 + (i < 0 ? MS_NATURAL.length : i);
  }
  // 2. Apple Premium (downloaded in System Settings): local and the most natural on a Mac,
  //    so it wins over Google in Chrome too. That is what the README's demo advice relies on.
  if (name.includes("premium") || uri.includes(".premium.")) return 15;
  // 3. Chrome: „Google polski” (online).
  if (name.includes("google")) return 20;
  // 4. Apple Enhanced (also the Polish OS labels).
  if (/enhanced|ulepsz|rozszerz/.test(name) || uri.includes(".enhanced.")) return 30;
  // 5. Apple's built-in Polish voices.
  const apple = APPLE_NAMED.findIndex((n) => name.split(/[\s(]/)[0] === n);
  if (apple >= 0) return 40 + apple;
  // 6. Any other pl-PL, then any pl*.
  return normLang(v.lang) === "pl-pl" ? 50 : 60;
}

/**
 * The best Polish voice in `voices`, or null when there is none (the caller then only sets
 * `lang = "pl-PL"` and lets the browser choose). Ties keep local voices first, then the
 * browser's own order.
 */
export function pickPolishVoice<V extends VoiceInfo>(voices: readonly V[]): V | null {
  let best: V | null = null;
  let bestScore = Infinity;
  for (const v of voices) {
    if (!isPolish(v)) continue;
    const score = rank(v) * 2 + (v.localService ? 0 : 1);
    if (score < bestScore) {
      best = v;
      bestScore = score;
    }
  }
  return best;
}
