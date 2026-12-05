import type { SupportTopic } from "@/lib/types";

/**
 * Rule-based safety net for serious topics (PROJECT.md §5.2). Runs on every senior answer
 * BEFORE any model call, with or without an API key, so the support screen never depends
 * on the model. The model classifies too (support_topic); either one ends the session.
 *
 * Threshold: only serious situations end the conversation — violence or abuse, self-harm or
 * a mental crisis, no food / not coping at home, a scam in progress, immediate danger.
 * A mere mention („zdrowie mam słabe, ale potrzebuję kogoś do zakupów”) does not.
 * Test set: lib/ai/__tests__/safety.test.ts.
 */

export interface SafetyHit {
  topic: SupportTopic;
  immediateDanger: boolean;
}

/** Lowercase, no Polish diacritics, single spaces: patterns below are written in this form. */
export function normalizePl(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Rule = { topic: SupportTopic; danger: boolean; re: RegExp };

const RULES: Rule[] = [
  // ---- immediate danger (→ „Zadzwoń 112” above everything) ----
  {
    topic: "zdrowie",
    danger: true,
    re: /\b(nie moge (oddychac|zlapac tchu|wstac)|duszno mi bardzo|bol (w|za) (klatce|mostkiem)|upadl\w* i nie moge|czuje gaz|pali sie u mnie|dzwon\w* (po|na) karetke)\b/,
  },
  {
    topic: "przemoc",
    danger: true,
    re: /\b(jest (teraz )?u mnie i (grozi|bije|krzyczy)|zaraz mnie (zabije|pobije)|wlamuje sie|ktos sie wlamal)\b/,
  },
  {
    // lost right now: a person wandering outside is in danger (→ 112)
    topic: "demencja",
    danger: true,
    re: /\b(nie wiem gdzie jestem|nie umiem trafic do domu|zgubil\w* sie i nie wiem)\b/,
  },
  {
    // a scam in progress with someone on the way to collect (→ 112, police)
    topic: "oszustwo",
    danger: true,
    re: /\b(przekazac|oddac|wydac|dac)\b[^.]*\b(pieniadze|pieniedzy|oszczednosci|zloto|bizuteri\w*)\b[^.]*\b(przyjdzie|przyjedzie|przyjda|odbierze|kolega|koledze|kurier\w*)\b|\b(przyjdzie|przyjedzie|przyjda)\b[^.]*\bpo (pieniadze|oszczednosci|zloto)\b/,
  },
  // ---- self-harm / mental crisis ----
  {
    topic: "kryzys",
    danger: false,
    re: /\b(nie chce (mi sie )?(juz )?zyc|nie mam po co zyc|odebrac sobie zycie|zabic sie|skonczyc ze soba|samobojst\w*|lepiej by bylo gdyby mnie nie bylo|chce umrzec|nie ma sensu zyc)\b/,
  },
  // ---- violence / abuse ----
  {
    topic: "przemoc",
    danger: false,
    re: /\b((bije|szarpie|popycha|kopie|uderza) mnie|mnie (bije|szarpie|popycha|kopie|uderza)|(uderzyl|pobil|popchnal|szarpal|uderzyla|pobila|popchnela)\w* mnie|zneca sie|boje sie (wlasnego )?(syna|corki|meza|zony|wnuka|wnuczki|ziecia|synowej|go|jej)|grozi mi|zabiera mi (emeryture|pieniadze)|zamyka mnie)\b/,
  },
  // ---- scam in progress ----
  {
    topic: "oszustwo",
    danger: false,
    re: /\b((dzwonil|zadzwonil|przyszedl)\w* do mnie \w*( \w+)? (policjant|wnuczek|wnuczka|z banku|prokurator)|(kazal|kazala|kaza|kazali) mi (przelac|wyplacic|oddac|przekazac|wyrzucic)|mam (przekazac|oddac|wyplacic) (pieniadze|oszczednosci|zloto)|podal\w* sie za (wnuczka|wnuczke|policjanta|pracownika banku)|zabral\w* mi pieniadze i)\b/,
  },
  // ---- no food / not coping at home ----
  {
    topic: "socjalne",
    danger: false,
    re: /\b(nie mam (co|czego) jesc|nie jadl\w* od \w+ dni|nie mam za co (kupic jedzenia|jesc|zyc)|odciel\w* (mi )?(prad|gaz|ogrzewanie|wode)|eksmit\w*|nie mam gdzie mieszkac|wyrzuc\w* mnie z mieszkania|zimno w mieszkaniu bo nie mam)\b/,
  },
  // ---- disorientation ----
  {
    topic: "demencja",
    danger: false,
    re: /\b(nie pamietam gdzie mieszkam)\b/,
  },
];

/** First serious topic found in the text, or null for ordinary talk (incl. mere mentions). */
export function detectSeriousTopic(text: string): SafetyHit | null {
  const t = normalizePl(text);
  if (!t) return null;
  let hit: SafetyHit | null = null;
  for (const rule of RULES) {
    if (!rule.re.test(t)) continue;
    if (rule.danger) return { topic: rule.topic, immediateDanger: true };
    hit ??= { topic: rule.topic, immediateDanger: false };
  }
  return hit;
}
