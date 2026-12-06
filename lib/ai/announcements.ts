import "server-only";

import { getProfile } from "@/lib/account/service";
import { notFound } from "@/lib/http";
import type { AnnouncementParseResult } from "@/lib/types";

import { hasSlashForms } from "./address";
import { draftFromText } from "./heuristics";
import { tryStructured } from "./provider";
import { INTRO_SYSTEM, PARSE_SYSTEM } from "./prompts";
import * as q from "./queries";
import { politeAddress } from "./polish";
import { detectSeriousTopic } from "./safety";
import { clip, stripPhoneNumbers, toSuggested } from "./sanitize";
import { introOutput, parseOutput } from "./schemas";

/**
 * Custom announcement parsing and the volunteer's drafted first message (PROJECT.md §8).
 * Both fall back to templates without a key or after 8 s.
 */

/** Used when the model's follow-up question has „Pan/Pani” forms (§12 brand voice). */
export const NEUTRAL_FOLLOW_UP = "Co dokładnie sprawia trudność i kiedy byłoby dobrze?";

/**
 * A sentence describing a serious situation never becomes an announcement: the answer is
 * `{ draft: null, followUp: null, support }` (§21, decision #28) → the fixed support screen.
 */
export async function parseAnnouncement(text: string): Promise<AnnouncementParseResult> {
  const hit = detectSeriousTopic(text);
  if (hit) return { draft: null, followUp: null, support: hit };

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

  if (out?.support_topic) {
    return {
      draft: null,
      followUp: null,
      support: { topic: out.support_topic, immediateDanger: out.immediate_danger },
    };
  }

  const draft = out ? toSuggested({ ...out, evidence: text }, slugs) : null;
  if (!draft) {
    const fallback = draftFromText(text);
    if (slugs.size && !slugs.has(fallback.draft.categorySlug)) fallback.draft.categorySlug = "inne";
    return fallback;
  }
  return {
    draft,
    followUp: out?.follow_up
      ? hasSlashForms(out.follow_up)
        ? NEUTRAL_FOLLOW_UP
        : clip(stripPhoneNumbers(out.follow_up), 200)
      : null,
  };
}

/** The senior's address form, or a polite one from the first name („Pani Halino”). */
function addressOf(ctx: q.IntroContextRow) {
  return ctx.addressForm ?? politeAddress(ctx.seniorFirstName);
}

function introTemplate(ctx: q.IntroContextRow, helperName: string) {
  const form = addressOf(ctx);
  const greeting = form ? `Dzień dobry, ${form}!` : "Dzień dobry!";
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
            `Senior: ${ctx.seniorFirstName}; forma zwracania się: ${addressOf(ctx) ?? "nieznana"}.`,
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
