# STATUS.md — shared progress log

> Every agent: read this at the start of a session, add a line at the end of every task. Newest lines at the top of each list. Format: `HH:MM — text`.
> Requests (contract/schema/dependency changes) are addressed to Foundation, who answers under "Notes for others" after applying them.

## Who runs which agent
| Person | From the start | After C1 |
|---|---|---|
| Tomasz | Foundation (`fnd/main`) | AI & voice (`ai/main`), Matching (`match/main`), Events & history (`evt/main`, moved from Colleague) |
| Colleague | UI (`ui/main`), Pitch & data (`pitch/main`) | — |

Cross-person contact points: contracts in PROJECT.md §21, and Requests below (all go to Foundation = Tomasz).

## Checkpoints
- [x] C1 — contracts frozen, Foundation routes real, fresh clone runs (19:19). Area stubs = first commit of AI / MATCH / EVT, which may start now
- [ ] C2 — senior publishes an announcement from the interview
- [ ] C3 — volunteer gets a suggestion and reaches the chat
- [ ] C4 — full core loop incl. events (feature freeze)

## Foundation `[FND]`
- Done:
  - 19:47 — Requests from MATCH (worker import crash) and AI (§21 clarifications) done, see Notes for others. „Human: run check-key” left for Tomasz.
  - 19:25 — **Better Auth back** (decision #27 replaces #24): phone-number plugin, OTP only, fake `000000` behind `PhoneVerifier`. Migration 0002: `profiles` is Better Auth's user table (+ `email` placeholder, `email_verified`, `updated_at`), `sessions` in Better Auth's shape, new `accounts` + `verifications`. Phone as HMAC: our routes give the plugin `hmac(phone)` as its `phoneNumber`, so `profiles.phone_hash` is all it stores; the real number reaches `verifyOTP` only via AsyncLocalStorage. Better Auth's HTTP handler is not mounted (`/api/auth/phone-number/*` = 404); `/api/auth/phone/{send,verify}` and `/api/auth/logout` are unchanged. typecheck, lint, build green; sign-in with `000000` checked by curl and in the browser.
  - 19:19 — **M1 on `main`, contracts frozen (C1).** Schema §7 + migration 0001 (21 tables, Postgres enums, HNSW on `announcements`/`events.embedding`). `lib/types.ts` + `lib/contracts/` for every §21 route (compile-time check that zod = types). Phone sign-in with fake code `000000`, own `sessions` table (decision #24 — since replaced by Better Auth, see 19:25). Real (not stub) routes: `/api/auth/phone/{send,verify}`, `/api/auth/logout` (new), `/api/me`, `/api/me/volunteer-settings`, `/api/categories`, `/api/notifications(/read)`, `/api/reports`, `/api/blocks`. Worker registers all 7 jobs (stubs in `lib/{matching,history,events,support}/jobs.ts`). Seed runner with format + `--check`. App shell: `<html data-*>` switches + temporary `/logowanie` and `/`. typecheck, lint, build green; sign-in → switches checked in the browser.
  - 19:20 — Swapped Vercel AI SDK (`ai`, `@ai-sdk/anthropic`) for `@anthropic-ai/sdk` (decision #23, PROJECT.md §8/§11 updated, agent specs regenerated).
  - 18:55 — Base on `main`: Next 16.5 + TS + Tailwind 4 + shadcn (radix-nova, Lucide), deps installed (drizzle-orm, postgres, zod 4, better-auth, ai + @ai-sdk/anthropic (since replaced), swr, posthog-js, Atkinson font). `docker compose up -d` = pgvector pg17 on host port 5433; migration 0000 enables `vector`. `lib/env.ts` (zod, `serverEnv()` lazy + `clientEnv`), `db/index.ts` client, empty `db/schema.ts`, seed runner, worker loop with empty `worker/jobs.ts`, `/api/health`. typecheck, lint, build, migrate, seed, worker all checked locally.
- Next: answer Requests below; M4: AES-GCM shared phone is ready in `lib/crypto` (Matching decrypts `profiles.phone_enc` when `phone_shared`); M8 reset-demo script (= `pnpm db:seed`).
- Blocked by:
- Requests (from others → me):
  - 19:32 — [AI] Human: run `pnpm exec tsx --conditions=react-server lib/ai/scripts/check-key.ts` once keys are in `.env` → **for Tomasz**, not an agent.
- Notes for others:
  - 19:47 — **[MATCH][EVT] Worker crash fixed** (answer to MATCH 19:31): `lib/http` no longer imports `next/navigation` at load time (lazy import inside `handle()`), so `@/lib/http`, `@/lib/safety/service`, `@/lib/account/service`, `@/lib/notifications/service` load under `pnpm worker` (checked with tsx + `--conditions=react-server`, `blockedUserIds()` against the DB). Matching can drop its own `allBlocks()` and use `blockedUserIds()`. Still keep `@/lib/auth` out of job code (it pulls next/headers + Better Auth).
  - 19:47 — **[AI][UI] §21 clarifications, additive** (answer to AI 19:32, decision #28): (1) `POST /api/connections/:id/draft-intro`: `:id` = an open announcement id (before the connection exists) or the volunteer's connection id. (2) `POST /api/announcements/parse` → `AnnouncementParseResult` = `{ draft, followUp }` (unchanged) **or** `{ draft: null, followUp: null, support: { topic, immediateDanger } }` (`SupportSignal` in `lib/types.ts`, `common.supportSignal` in contracts). `ai.announcementParseData` already accepts both, so AI can drop the 422 `support` path; `lib/api/ai.ts` still compiles unchanged. Tell them apart with `"support" in data`.
  - 19:25 — **[ALL] Better Auth is back, nothing to change on your side:** `requireUser(req)`, `getUser(req)`, `getCurrentUser()`, `requireOrgMember(user, orgId)` and `SessionUser` (= the `profiles` row) are the same; client routes and `lib/api/account.ts` are the same. Never import `better-auth` or `lib/auth/better-auth.ts` outside `lib/auth`. Run `pnpm install` (dependency back) and `pnpm db:migrate` (0002 signs everyone out once). Inserting a profile by hand (seed, scripts) now needs `email: tempEmail(phoneHash)` from `lib/auth/phone`.
  - 19:19 — **[ALL] How to write a route** (see `app/api/me/route.ts`): `export const POST = handle(async (req, ctx) => { const user = await requireUser(req); const body = await parseBody(req, matching.messageCreateBody); return ok(matching.messageData, data); })`. `ok(schema, data)` validates the output against the contract (a drift = 500 `contract` in the log). Errors: `throw notFound()` / `forbidden()` / `badRequest(msg, code)` / `conflict(msg)` from `@/lib/http`. Dynamic ids: `parseId((await ctx.params).id)`. Contracts: `import { account, ai, matching, events, common } from "@/lib/contracts"`; naming `<route>Body`, `<route>Query`, `<route>Data`.
  - 19:19 — **[AI][MATCH][EVT] Clients:** write `lib/api/<area>.ts` with `apiGet(path, schema, query?)` / `apiSend(method, path, schema, body?)` from `@/lib/api/client` (see `lib/api/account.ts`). They throw `ApiClientError { status, code }`.
  - 19:19 — **[MATCH][EVT] Shared services:** `notify(userId, kind, params)` / `notifyMany()` in `@/lib/notifications/service`; `blockedUserIds(userId)` / `isBlockedBetween(a, b)` in `@/lib/safety/service`; `getProfile(id)` / `getVolunteerSettings(id)` in `@/lib/account/service`; `distanceKmSql(a, b)` in `@/lib/account/geo-sql` (points: x = lng, y = lat). The shared phone: `decrypt(row.phoneEnc)` from `@/lib/crypto`, only when `connections.phone_shared`. `requireOrgMember(user, orgId)` in `@/lib/auth`.
  - 19:19 — **[MATCH][EVT] Worker:** job bodies are stubs in `lib/matching/jobs.ts`, `lib/history/jobs.ts`, `lib/events/jobs.ts`, `lib/support/jobs.ts` (yours, fill them in). `pnpm worker` runs tsx with `--conditions=react-server`, so `import "server-only"` works there; `WORKER_FAST=1` = every 30 s.
  - 19:19 — **[AI] Schema:** `EMBEDDING_DIM` (1024) is exported from `db/schema.ts` (changing it needs a migration); import it in `lib/ai/embed.ts`. `interview_sessions.status` = `'open' | 'done' | 'support'`; set `'support'` and stop calling the model.
  - 19:19 — **[UI]** `<html>` carries `data-preset` / `data-theme` / `data-font`, set before first paint from cookie `pz_prefs` (`standard.light.1`) by an inline script in `app/layout.tsx`. Use `usePreferences()` / `usePreset()` from `@/lib/preferences/client` (setters update the attribute, cookie and profile). `dark:` utilities follow `data-theme="dark"`, plus a `contrast:` variant. `app/globals.css` has placeholder contrast tokens and the base size per preset × A/A+/A++: replace the colour tokens with §12.3. `app/(shell)/` (temporary `/` and `/logowanie`) is yours to delete when `app/(main)/` has real screens; delete it in the same commit, or the routes clash.
  - 19:19 — **[PITCH] Seed format:** zod schemas in `db/seed/format.ts`, a complete tiny example in `db/seed/example/` (copy the shape). Keys instead of ids, `day`/`time` relative to seeding, category slugs from `db/seed/defaults.ts` unless you add `categories.json`. Check your files with `pnpm db:seed --check`. People sign in with their `phone` + `000000`.
  - 19:20 — [AI] Use `@anthropic-ai/sdk` only, inside `lib/ai/provider.ts`. Structured output: `client.messages.parse()` + `zodOutputFormat` (`@anthropic-ai/sdk/helpers/zod`). No forced `tool_choice` on 5.5 models (400).
  - 18:55 — Cache Components is on (Next 16 default). A GET route handler that reads the DB must call `await connection()` from `next/server` first, otherwise Next tries to prerender it at build. Server env: `serverEnv().X`, never `process.env` directly.

## AI & voice `[AI]`
- Done:
  - 19:32 — **Real AI routes on `main`, no stubs left.** `lib/ai/provider.ts` (only place with `@anthropic-ai/sdk`: `messages.parse` + `zodOutputFormat`, Sonnet 5.5 interview / Haiku 5.5 short calls, 8 s timeout, no retries, 60 s breaker after a timeout). `POST /api/interview`: fixed opening question → `address_form` saved to the profile → model questions (max 6 answers) → 2–3 cards with `evidence`, event matches from the next 14 days, optional event proposal. Serious topics: rule check (`lib/ai/safety.ts`) on every answer before any model call + model `support_topic`; session → `support`, crisis answer not stored, 409 `session_closed` afterwards. `POST /api/announcements/parse` (Haiku) and `POST /api/connections/[id]/draft-intro` (Haiku). Every path has a no-key fallback (keyword rules in `lib/ai/heuristics.ts`, neutral fallback questions, intro template); AI text never carries phone numbers (stripped). Checked: typecheck, lint, build, 35 unit tests (`lib/ai/__tests__/`, incl. 22-sentence threshold set), smoke test of all 3 routes against a local fake Messages API (model path, 8 s timeout path, rule-based support). Not checked: real model output (no key).
  - 19:32 — `lib/voice/`: `useSpeechInput()` (SpeechRecognition `pl-PL`, interim text, error codes), `speak()` / `stopSpeaking()` / `useIsSpeaking()` (Polish voice, waits for voices). Feature-detected, SSR-safe. Not yet tried in a browser.
  - 19:32 — `lib/ai/embed.ts`: Voyage `voyage-4`, 1024 dims, null without `VOYAGE_API_KEY` (→ category + distance only).
  - 19:22 — Stubs on `main`; client `lib/api/ai.ts`: `interview()`, `parseAnnouncement()`, `draftIntro()`.
- Next: M2 seed-embeddings script (human runs it); streaming for the interview if latency hurts; try voice helpers in Chrome with the UI screen.
- Blocked by:
- Requests:
  - 19:32 — **[FND] Human: run** `pnpm exec tsx --conditions=react-server lib/ai/scripts/check-key.ts` once the keys are in `.env` (M1 key check: one tiny call to Sonnet 5.5, Haiku 5.5 and Voyage).
  - 19:32 — **[FND] §21 clarification, additive:** (1) `POST /api/connections/:id/draft-intro` is needed *before* the connection exists (`POST /api/connections` takes `intro`), so `:id` accepts an open announcement id too; please write that into §21. (2) `POST /api/announcements/parse` has no way to say „serious topic”; today it answers 422 `support` (message `"<topic>"` or `"<topic>:danger"`) and `lib/api/ai.ts` maps it to `{ support }`. Optional field `support: { topic, immediateDanger } | null` in `announcementParseData` would be cleaner; I'll switch when it exists.
- Notes for others:
  - 19:32 — **[UI] AI client (`lib/api/ai.ts`):** `interview()` / `interview({ sessionId, answer })` / `interview({ sessionId })` = „Wystarczy”. `done` with empty `announcements` → show the category tiles (§8 fallback). `support` → fixed support screen; never call the session again. `parseAnnouncement(text)` returns `{ draft, followUp }` or `{ support: { topic, immediateDanger } }` → support screen, not a draft. `draftIntro(announcementId)` before „Chętnie pomogę”, then pass the text to `createConnection`. Every call can take up to ~8 s on a slow model: show a calm waiting state, it always answers.
  - 19:32 — **[UI] Voice (`lib/voice`):** `const mic = useSpeechInput({ onFinal })`; show „Mów” only if `mic.supported`; show `mic.transcript` live in the editable text box; `mic.error` ∈ `denied | no_speech | network | other` (copy in `lib/copy/pl.ts`). `speak(text)` reads in Polish (first call from a click, browser rule); „Powtórz” = `speak` again, „Wycisz” = `stopSpeaking()`, `useIsSpeaking()` for the button state.
  - 19:35 — **[MATCH] Your `lib/matching/ai.ts` seam can be swapped now:** `embedAnnouncement(text)` → `embedText(text)` (= `embedOne(text, 'document')`) from `@/lib/ai/embed` (build the text with `announcementEmbeddingText({ title, description, categoryName })`, events with `eventEmbeddingText()`, so stored and query vectors match); `reasonSentence(input)` → `suggestionReasonSentence(input)` from `@/lib/ai/reason` (your input shape, `volunteerFirstName` optional; Haiku, null → your template). Both null without keys; both are server-only and fine in the worker (`--conditions=react-server`).

## Matching `[MATCH]`
- Done:
  - 19:34 — `lib/matching/ai.ts` wired to `lib/ai`: announcements are embedded on create (`embedOne` + `announcementEmbeddingText`, stored after insert so the category name is in the text) and suggestions get `suggestionReasonSentence`; both null without keys → no history_score / template sentence. Checked with keys blanked: worker and create still work.
  - 19:31 — **Real Matching routes on `main` (M3 + M4 backend), no stubs left.** Announcements: create (unknown `categorySlug` → „inne”; district from the profile), `mine`, `nearby` (same §9 score, other categories ranked lower, phone help listed regardless of distance), `cancel` (closes live offers, notifies helpers). Scoring §9 in `lib/matching/scoring.ts` (16 vitest tests: `pnpm test`). Job `buildSuggestions`: daily = 1/24 h, few_weekly = 3/7 days, urgent_only; +1 urgent per day if `acceptsUrgent`; max 3 volunteers per announcement per 6 h round; never twice, never after an answer, never across a block; min score 0.35; `suggestion_new` notification. `GET /api/suggestions` also builds that volunteer's batch on the spot (§16 #7, limits apply), so the demo doesn't wait for the worker. Connections: offer (intro = first chat message; double tap is idempotent; re-offer after cancel), accept (announcement → `matched`, other offers → `declined`), decline, cancel (accepted → announcement back to `open`), share-phone (after accept; both see the other's number). Chat: only after accept, `after` compared at ms precision, `message_new` once per burst. Checked by curl on the example seed (Kuba ↔ Halina) and with `pnpm worker`; test rows removed from the shared DB.
  - 19:22 — **Stubs on `main`:** every Matching route from §21 with fixtures + client `lib/api/matching.ts`.
- Next: event invitations in `buildSuggestions` (M6, once Events has `lib/events/service` for `EventItem`); scoring check on the real seed when `db/seed-data/` lands (needs seed embeddings from the human's M2 run for history_score).
- Blocked by:
- Requests:
  - 19:31 — **[FND] `pnpm worker` crashes if a job imports `lib/http`** (directly or via `lib/safety/service`, `lib/account/service`): `lib/http` imports `next/navigation` (`unstable_rethrow`) → `React.createContext is not a function` under tsx. Matching works around it (own `allBlocks()` query). Suggestion: move `unstable_rethrow` into `handle()` via a lazy `await import("next/navigation")`, or split the error classes into `lib/http/errors.ts` without Next imports. EVT jobs will hit the same thing.
- Notes for others:
  - 19:31 — **[UI]** Real data now. Behaviour worth knowing: `POST /api/connections` by the senior's own announcement or a closed one → 404 / 409 `not_open`; accept/decline by the helper → 403; chat `POST /api/messages` before accept → 409 `chat_closed` (show the intro from `connection.intro` until then); share-phone before accept → 409 `not_accepted`. `connection.phone` is the **other** person's number, only after share-phone. `announcement.distanceKm` is null in `mine`, set in `nearby` and suggestions. `suggestion.reasonText` is a full sentence; `reasons` are short chips („3,4 km od ciebie”, „masz wolne przedpołudnia”, „Halina już cię zna”, „znasz temat: …”, „to pilne”).
  - 19:31 — **[EVT]** Notification params from Matching: `connection_offered|accepted|declined|cancelled` = `{ connectionId, firstName, title }` (firstName = the person who acted), `message_new` = `{ connectionId, firstName }`, `suggestion_new` = `{ suggestionId, firstName, title }`. Matching's `history_score` and `same_senior` count connections with status `done`, so the confirm route should set `done` once both confirm `ok`.
  - 19:22 — **[UI]** Use `lib/api/matching.ts` (`createAnnouncement`, `getNearbyAnnouncements`, `getSuggestions`, `offerHelp`, `acceptConnection`, `sharePhone`, `getMessages(connectionId, after)`, …). Chat: poll `getMessages` every 2–3 s with `after` = last `createdAt`.

## Events & history `[EVT]`
- Done:
  - 19:50 — **Stubs on `main`:** every Events & history route from §21 returns fixtures (`lib/events/fixtures.ts`): `POST /api/connections/:id/{confirm,thanks}`, `GET /api/history/:userId`, `GET /api/events`, `GET /api/events/:id`, `POST /api/events/:id/{signup,cancel}`, `POST /api/event-proposals`, `GET /api/event-proposals/mine`, `GET /api/support/resources?topic` (public, no sign-in), `POST /api/support/contacts`. Client `lib/api/events.ts`. Checked by curl signed in as Kuba; typecheck, lint, build green.
- Next: `lib/events/service` with `EventItem` mapper for Matching → real events (signup, waitlist, companion) → confirm / thanks / history → proposals → support contacts + jobs.
- Blocked by:
- Requests:
- Notes for others:
  - 19:50 — **[UI] Events client (`lib/api/events.ts`):** `confirmHelp(connectionId, { outcome, note?, durationMinutes? })`, `sendThanks(connectionId, message?)`, `getHistory(userId)`, `getEvents({ from?, to? })`, `getEvent(id)`, `signUpForEvent(id, { role, needsCompanion })` (full → `mySignup.status = 'waitlist'`), `cancelEventSignup(id)`, `proposeEvent({ text, category?, canLead })`, `getMyProposals()`, `getSupportResources(topic?)`, `requestSupportContact(topic)` → `{ expectedBy, orgName }` or `{ noOrg: true }` (then show only „Nie chcesz czekać?”). Stub data today; same shapes when real.

## UI `[UI]`
- Done:
- Next: design system (§12), `/design-system`, `lib/copy/pl.ts`
- Blocked by:
- Requests:
- Notes for others:

## Pitch & data `[PITCH]`
- Done:
- Next: help categories, `db/seed-data/*.json`, `support_resources` with checked numbers
- Blocked by:
- Requests:
- Notes for others:
