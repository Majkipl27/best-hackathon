import "server-only";

import { z } from "zod";

import { tryStructured } from "./provider";
import { clip, stripPhoneNumbers } from "./sanitize";

/**
 * Suggestion text for volunteers (PROJECT.md §8, §9): reason fragments → one friendly
 * sentence („Pani Halina mieszka 600 m od ciebie, pomagałeś już z telefonem”).
 * Null = no key / timeout / refusal → Matching uses its template.
 */

const SYSTEM = `You write one short, friendly Polish sentence for a volunteer in the app „Pomożesz?” (Gliwice), explaining why this senior's request suits them.
- Informal "ty" towards the volunteer; refer to the senior by first name with „Pani/Pan” when the address form shows it, else by first name.
- Use only the given facts (distance, past help, availability); never invent any.
- Max 25 words, no emoji, no phone numbers, no exclamation marks.`;

export async function suggestionReasonSentence(input: {
  /** Optional: lets the sentence open with the volunteer's name. */
  volunteerFirstName?: string;
  seniorFirstName: string;
  addressForm: string | null;
  title: string;
  reasons: string[];
}): Promise<string | null> {
  if (input.reasons.length === 0) return null;
  const out = await tryStructured(
    {
      tier: "fast",
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            `Wolontariusz: ${input.volunteerFirstName || "(imię nieznane)"}.`,
            `Senior: ${input.seniorFirstName}; forma zwracania się: ${input.addressForm ?? "nieznana"}.`,
            `Ogłoszenie: ${input.title}.`,
            `Powody: ${input.reasons.join("; ")}.`,
          ].join("\n"),
        },
      ],
      schema: z.object({ sentence: z.string() }),
      effort: "low",
      maxTokens: 800,
    },
    "reason sentence",
  );
  const sentence = out?.sentence ? clip(stripPhoneNumbers(out.sentence), 200) : "";
  return sentence || null;
}
