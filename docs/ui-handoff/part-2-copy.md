# Part 2 — Plain-language copy pass (M8)

Read `docs/ui-handoff/README.md` first (context, rules, setup, how to merge). Branch: `ui/p2`.
STATUS tag: `[UI-p2]`.

## Goal

Every word a user sees is warm, plain Polish in short sentences, uses one consistent form of
address, and matches the labels the pitch uses. This is milestone M8 „Plain-language copy pass
(incl. the after-help question wording)”.

## You own

- The **UI sections** of `lib/copy/pl.ts` — **values only**: `app`, `common`, `states`, `nav`,
  `display`, `auth`, `onboarding`, `home`, `help`, `report`, `notifications`, `designSystem`.
  Keys and function signatures are used by every agent's screens: don't rename or remove a key,
  don't change parameters. If a key is wrong, add a new one next to it and write a Request to
  the screen's owner to switch.
- `lib/copy/format.ts` (dates, distances, durations; Europe/Warsaw).

**Not yours** (see `STATUS.md` → „UI screens split”): `interview`, `announcement`, `support`,
`voice` (AI), `suggestion`, `connection`, `chat` (Matching), `events`, `afterHelp` (Events),
`history` (Pitch & data). Review them too, but send the fixes as Requests to the owner with the
exact old → new text; never edit, reorder or reformat their sections.

Other parts may add **new** keys to `pl.ts` in their own sections while you work; merge often
(`git fetch && git merge origin/main`) to keep conflicts small.

## Rules for the texts (from PROJECT.md §12 „Brand voice” and §5)

- Warm, plain Polish, short sentences, **neutral forms that work for every age**
  („Powiedz, w czym pomóc”). Avoid gendered forms like „sam(a)”, „powiedział(a)” in visible
  text; rephrase neutrally (e.g. „gdy udostępnisz go w rozmowie”). When the screen knows the
  person, `profile.addressForm` („Pani Halino”) may be used — those variants are functions with
  a parameter (see `support.warmFor(g)`).
- Don't mix forms on one screen: a senior flow addressed politely („Czy chce Pani…”) must not
  switch to „Możesz…”, „Twojej zgody”, „grozi Ci” (reported by AI in STATUS, C2 note 3).
- Button labels follow the loop: **„Porozmawiajmy” / „Opublikuj” → „Chętnie pomogę” →
  „Dziękuję” → „Podaj dalej”**, plus „Wystarczy”, „Potrzebuję kogoś do towarzystwa”. Don't
  change these — the demo script and slides quote them.
- No jargon („powiadomienie push”, „sesja”, „status”), no English, no exclamation-mark spam.
- Never write a phone number in copy (numbers come from `support_resources`).
- Errors say what happened and what to do next („Nie udało się wysłać. Spróbuj jeszcze raz.”).

## Tasks (in order)

1. Read all of `pl.ts` top to bottom and list problems (mixed forms, long sentences, unclear
   words, typos, wrong Polish plural forms). Note which screen uses each key:
   `grep -rn "pl\.<section>\.<key>" app components`.
2. Fix your senior-facing sections first: `auth`, `onboarding`, `home`, `help`,
   `notifications`, `nav`, `states`, `common`. Then write one Request per other owner with the
   proposed changes for their sections.
3. **After-help question** (`afterHelp`, Events' section, shown on `/potwierdz/[id]`): propose
   one clear question („Czy pomoc się odbyła?”), plain answers, no blame in „Coś poszło nie
   tak” — as a Request to Events.
4. Notification texts (`notifications`): read each with the params the backend sends (listed in
   `STATUS.md` → Events 20:35 and the `notifications` doc comment). `support_contact_reminder`
   goes to **organization members only**, never to the senior.
5. Check every screen in the browser (signed in as Halina / Kuba, see README §4) for texts that
   are **not** in `pl.ts` (hard-coded Polish in a component). Report them as Requests to the
   folder's owner.
6. When a label changes that the pitch quotes, add a line for Pitch in their STATUS section
   (`[UI→PITCH] label X is now Y`), they sync `pitch/script.md`.

## Done when

- No mixed forms of address inside one flow; no gendered „(a)” forms in visible text.
- `pnpm typecheck && pnpm lint && pnpm build` green, merged to `main`, STATUS line
  `[UI-p2] copy pass` listing what changed and which Requests you sent.
