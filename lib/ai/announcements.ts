import "server-only";

import { getProfile } from "@/lib/account/service";
import { ApiError, notFound } from "@/lib/http";
import type { SuggestedAnnouncement, SupportTopic } from "@/lib/types";

import { draftFromText } from "./heuristics";
import { tryStructured } from "./provider";
import { INTRO_SYSTEM, PARSE_SYSTEM } from "./prompts";
import * as q from "./queries";
import { detectSeriousTopic } from "./safety";
import { clip, stripPhoneNumbers, toSuggested } from "./sanitize";
import { introOutput, parseOutput } from "./schemas";

/**
 * Custom announcement parsing and the volunteer's drafted first message (PROJECT.md §8).
 * Both fall back to templates without a key or after 8 s.
 */

/**
 * A custom announcement that describes a serious situation must not reach volunteers.
 * §21 has no field for it, so the route answers 422 `support` with message
 * "<topic>" or "<topic>:danger"; lib/api/ai.ts turns it into `{ support }` for the UI.
 */
export class SupportNeededError extends ApiError {
  constructor(topic: SupportTopic, immediateDanger: boolean) {
    super(422, "support", immediateDanger ? `${topic}:danger` : topic);
  }
}

export async function parseAnnouncement(
  text: string,
): Promise<{ draft: SuggestedAnnouncement; followUp: string | null }> {
  const hit = detectSeriousTopic(text);
  if (hit) throw new SupportNeededError(hit.topic, hit.immediateDanger);

  const categories = await q.categorySlugs();
  const slugs = new Set(categories.map((c) => c.slug));
  const out = await tryStructured(
    {
      tier: "fast",
      system: PARSE_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Kategorie (slug: nazwa): ${categories.map((c) => `${c.slug}: ${c.namePl}`).join("; ")}.\n\n<zdanie>\n${text}\n</zdanie>`,
        },
      ],
      schema: parseOutput,
      effort: "low",
      maxTokens: 1_500,
    },
    "announcement parse",
  );

  if (out?.support_topic) throw new SupportNeededError(out.support_topic, out.immediate_danger);

  const draft = out ? toSuggested({ ...out, evidence: text }, slugs) : null;
  if (!draft) {
    const fallback = draftFromText(text);
    if (slugs.size && !slugs.has(fallback.draft.categorySlug)) fallback.draft.categorySlug = "inne";
    return fallback;
  }
  return {
    draft,
    followUp: out?.follow_up ? clip(stripPhoneNumbers(out.follow_up), 200) : null,
  };
}

function introTemplate(ctx: q.IntroContextRow, helperName: string) {
  const greeting = ctx.addressForm ? `Dzień dobry, ${ctx.addressForm}!` : "Dzień dobry!";
  const me = helperName ? ` Mam na imię ${helperName} i mieszkam niedaleko.` : "";
  return `${greeting}${me} Chętnie pomogę: ${ctx.title.toLowerCase()}. Kiedy będzie wygodnie?`;
}

/**
 * `id` is a connection id (the helper's own connection) or, before „Chętnie pomogę”
 * created the connection, the id of an open announcement.
 */
export async function draftIntro(userId: string, id: string): Promise<{ intro: string }> {
  const ctx =
    (await q.introContextByConnection(id, userId)) ?? (await q.introContextByAnnouncement(id));
  if (!ctx || ctx.seniorId === userId) throw notFound();

  const helper = await getProfile(userId);
  const out = await tryStructured(
    {
      tier: "fast",
      system: INTRO_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            `Wolontariusz: ${helper.firstName || "(imię nieznane)"}.`,
            `Senior: ${ctx.seniorFirstName}; forma zwracania się: ${ctx.addressForm ?? "nieznana"}.`,
            `Ogłoszenie: ${ctx.title} (${ctx.categoryName}), ${ctx.whenText}.`,
            `Opis: ${ctx.description}`,
          ].join("\n"),
        },
      ],
      schema: introOutput,
      effort: "low",
      maxTokens: 1_000,
    },
    "draft intro",
  );
  const intro = out?.intro ? clip(stripPhoneNumbers(out.intro), 500) : "";
  return { intro: intro || introTemplate(ctx, helper.firstName) };
}
