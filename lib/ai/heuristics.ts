import type { HelpMode, SuggestedAnnouncement, Urgency } from "@/lib/types";

import { normalizePl } from "./safety";

/**
 * No-AI fallbacks: keyword rules that turn what the senior said into announcement drafts.
 * Used when there is no API key, on timeout (8 s) or on a refusal, so the demo never
 * depends on a live model. Deliberately simple and predictable.
 */

interface CategoryRule {
  slug: string;
  re: RegExp;
  title: string;
  description: string;
  mode: HelpMode[];
}

/** Order = priority when one sentence matches several. Slugs from db/seed/defaults.ts. */
const CATEGORY_RULES: CategoryRule[] = [
  {
    slug: "zakupy",
    re: /\b(zakup\w*|sklep\w*|siatk\w*|siatek|apte\w*|biedronk\w*|lidl\w*|chleb\w*|recept\w*)\b/,
    title: "Pomoc przy zakupach",
    description: "Potrzebuję kogoś, kto pomoże zrobić zakupy i przynieść je do domu.",
    mode: ["in_person"],
  },
  {
    slug: "telefon-komputer",
    re: /\b(smartfon\w*|komork\w*|komputer\w*|internet\w*|tablet\w*|zdjec\w*|zdjecie|whatsapp\w*|messenger\w*|aplikacj\w*|telefon (mi )?sie|w telefonie|z telefonem|obslug\w* telefon\w*)\b/,
    title: "Pomoc z telefonem",
    description: "Potrzebuję kogoś, kto cierpliwie pokaże, jak to zrobić w telefonie.",
    mode: ["in_person", "phone"],
  },
  {
    slug: "lekarz",
    re: /\b(lekarz\w*|przychodni\w*|wizyt\w*|szpital\w*|badani\w*|rehabilitacj\w*)\b/,
    title: "Towarzystwo w drodze do lekarza",
    description: "Szukam kogoś, kto pójdzie ze mną do lekarza.",
    mode: ["in_person"],
  },
  {
    slug: "urzedy",
    re: /\b(urzad\w*|urzed\w*|papier\w*|pism\w*|formularz\w*|zus\w*|wniosek|wnioski\w*|poczt\w*|rachun\w*|oplat\w*)\b/,
    title: "Pomoc w sprawach urzędowych",
    description: "Potrzebuję pomocy z pismem albo sprawą w urzędzie.",
    mode: ["in_person", "phone"],
  },
  {
    slug: "naprawy",
    re: /\b(napraw\w*|kran\w*|kapie|zarow\w*|zepsu\w*|polk\w*|cieknie|drzwi|zamek|karnisz\w*|gniazdk\w*)\b/,
    title: "Drobna naprawa w domu",
    description: "Potrzebuję kogoś, kto pomoże z drobną naprawą w domu.",
    mode: ["in_person"],
  },
  {
    slug: "transport",
    re: /\b(dojech\w*|dojazd\w*|podwiez\w*|zawiez\w*|autobus\w*|tramwaj\w*|cmentarz\w*|samochod\w*)\b/,
    title: "Podwiezienie",
    description: "Szukam kogoś, kto mnie podwiezie albo pojedzie ze mną komunikacją.",
    mode: ["in_person"],
  },
  {
    slug: "dom",
    re: /\b(sprzat\w*|okn\w*|pranie|prasowani\w*|odkurz\w*|firan\w*|ciezk\w* rzeczy)\b/,
    title: "Pomoc w domu",
    description: "Potrzebuję pomocy przy cięższych pracach w domu.",
    mode: ["in_person"],
  },
  {
    slug: "zwierzeta",
    re: /\b(pies|psa|psem|kot|kota|kotem|wyprowadz\w*)\b/,
    title: "Pomoc przy zwierzaku",
    description: "Szukam kogoś, kto pomoże przy moim zwierzaku.",
    mode: ["in_person"],
  },
  {
    slug: "rozmowa-telefoniczna",
    re: /\b(nie mam z kim (porozmawiac|pogadac)|nikt (do mnie )?nie dzwoni|porozmawia\w* przez telefon)\b/,
    title: "Rozmowa przez telefon",
    description: "Chętnie porozmawiam z kimś przez telefon raz na jakiś czas.",
    mode: ["phone"],
  },
  {
    slug: "spacer",
    re: /\b(spacer\w*|samotn\w*|nudz\w*|wyjsc z domu|wychodz\w*|park\w*|sam w domu|sama w domu|towarzyst\w*)\b/,
    title: "Wspólny spacer i rozmowa",
    description: "Chętnie pójdę z kimś na spacer i porozmawiam.",
    mode: ["in_person"],
  },
];

/** Split into sentences, keeping the original wording for `evidence`. */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function clip(text: string, max: number) {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/** Category slug for free text, or null when nothing matches. */
export function guessCategory(text: string): CategoryRule | null {
  const t = normalizePl(text);
  return CATEGORY_RULES.find((r) => r.re.test(t)) ?? null;
}

const DAYS: [RegExp, string][] = [
  [/\bdzis\w*\b/, "dzisiaj"],
  [/\bpojutrze\b/, "pojutrze"],
  [/\bjutr\w*\b/, "jutro"],
  [/\bponiedzial\w*\b/, "w poniedziałek"],
  [/\bwtor\w*\b/, "we wtorek"],
  [/\bsrod\w*\b/, "w środę"],
  [/\bczwart\w*\b/, "w czwartek"],
  [/\bpiat\w*\b/, "w piątek"],
  [/\bsobot\w*\b/, "w sobotę"],
  [/\bniedziel\w*\b/, "w niedzielę"],
  [/\bweekend\w*\b/, "w weekend"],
];
const TIMES: [RegExp, string][] = [
  [/\brano\b|\bprzed poludniem\b/, "rano"],
  [/\bpo poludniu\b|\bpopoludni\w*\b/, "po południu"],
  [/\bwieczor\w*\b/, "wieczorem"],
];

/** „w czwartek rano”, or a neutral default. */
export function guessWhen(text: string): string {
  const t = normalizePl(text);
  const day = DAYS.find(([re]) => re.test(t))?.[1];
  const time = TIMES.find(([re]) => re.test(t))?.[1];
  if (day && time) return `${day} ${time}`;
  return day ?? (time ? `w tym tygodniu, ${time}` : "w tym tygodniu");
}

export function guessUrgency(text: string): Urgency {
  const t = normalizePl(text);
  if (/\b(pilne|pilnie|natychmiast|jak najszybciej|dzis\w*)\b/.test(t)) return "urgent";
  if (/\b(jutr\w*|szybko|w tym tygodniu)\b/.test(t)) return "soon";
  return "normal";
}

export function guessMode(text: string, fallback: HelpMode[]): HelpMode[] {
  const t = normalizePl(text);
  if (/\bprzez telefon\b|\btelefonicznie\b/.test(t)) return ["phone"];
  return fallback;
}

/** Custom announcement without a model: one sentence → draft. */
export function draftFromText(text: string): {
  draft: SuggestedAnnouncement;
  followUp: string | null;
} {
  const rule = guessCategory(text);
  const clean = clip(text.replace(/\s+/g, " ").trim(), 1000);
  return {
    draft: {
      categorySlug: rule?.slug ?? "inne",
      title: rule?.title ?? clip(clean.replace(/[.!?…]+$/, ""), 60),
      description: clean,
      whenText: guessWhen(text),
      mode: guessMode(text, rule?.mode ?? ["in_person"]),
      urgency: guessUrgency(text),
      evidence: clip(clean, 200),
    },
    followUp: rule ? null : "Proszę powiedzieć jeszcze jednym zdaniem, w czym dokładnie pomóc.",
  };
}

/**
 * Interview without a model: up to 3 announcements from the senior's answers, one per
 * category, in the order they were mentioned. Empty → the UI shows category tiles.
 */
export function announcementsFromAnswers(answers: string[]): SuggestedAnnouncement[] {
  const found = new Map<string, SuggestedAnnouncement>();
  for (const sentence of answers.flatMap(sentences)) {
    const rule = guessCategory(sentence);
    if (!rule || found.has(rule.slug)) continue;
    found.set(rule.slug, {
      categorySlug: rule.slug,
      title: rule.title,
      description: rule.description,
      whenText: guessWhen(sentence),
      mode: guessMode(sentence, rule.mode),
      urgency: guessUrgency(sentence),
      evidence: clip(sentence, 200),
    });
    if (found.size === 3) break;
  }
  return [...found.values()];
}

/**
 * Address form from the answer to the opening question, without a model.
 * „Proszę mówić Pani Halino.” → „Pani Halino”; „Halina” → „Halina”; too long → null.
 */
export function guessAddressForm(answer: string): string | null {
  const m = answer.match(/\b(Pani|Pan|Panie)\s+([A-ZĄĆĘŁŃÓŚŹŻ][\p{L}-]+)/u);
  if (m) return `${m[1]} ${m[2]}`;
  const words = answer
    .replace(/[.,!?…„”"]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => !/^(prosze|proszę|mowic|mówić|do|mnie|po|imieniu|na|mi|jestem|mam)$/i.test(w));
  if (words.length >= 1 && words.length <= 2 && words.every((w) => /^[A-ZĄĆĘŁŃÓŚŹŻ]/u.test(w))) {
    return words.join(" ");
  }
  return null;
}
