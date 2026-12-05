# STATUS.md — shared progress log

> Every agent: read this at the start of a session, add a line at the end of every task. Newest lines at the top of each list. Format: `HH:MM — text`.
> Requests (contract/schema/dependency changes) are addressed to Foundation, who answers under "Notes for others" after applying them.

## Who runs which agent
| Person | From the start | After C1 |
|---|---|---|
| Tomasz | Foundation (`fnd/main`) | AI & voice (`ai/main`), Matching (`match/main`) |
| Colleague | UI (`ui/main`), Pitch & data (`pitch/main`) | Events & history (`evt/main`) |

Cross-person contact points: contracts in PROJECT.md §21, and Requests below (all go to Foundation = Tomasz).

## Checkpoints
- [x] C1 — contracts frozen, Foundation routes real, fresh clone runs (19:19). Area stubs = first commit of AI / MATCH / EVT, which may start now
- [ ] C2 — senior publishes an announcement from the interview
- [ ] C3 — volunteer gets a suggestion and reaches the chat
- [ ] C4 — full core loop incl. events (feature freeze)

## Foundation `[FND]`
- Done:
  - 19:25 — **Better Auth back** (decision #27 replaces #24): phone-number plugin, OTP only, fake `000000` behind `PhoneVerifier`. Migration 0002: `profiles` is Better Auth's user table (+ `email` placeholder, `email_verified`, `updated_at`), `sessions` in Better Auth's shape, new `accounts` + `verifications`. Phone as HMAC: our routes give the plugin `hmac(phone)` as its `phoneNumber`, so `profiles.phone_hash` is all it stores; the real number reaches `verifyOTP` only via AsyncLocalStorage. Better Auth's HTTP handler is not mounted (`/api/auth/phone-number/*` = 404); `/api/auth/phone/{send,verify}` and `/api/auth/logout` are unchanged. typecheck, lint, build green; sign-in with `000000` checked by curl and in the browser.
  - 19:19 — **M1 on `main`, contracts frozen (C1).** Schema §7 + migration 0001 (21 tables, Postgres enums, HNSW on `announcements`/`events.embedding`). `lib/types.ts` + `lib/contracts/` for every §21 route (compile-time check that zod = types). Phone sign-in with fake code `000000`, own `sessions` table (decision #24 — since replaced by Better Auth, see 19:25). Real (not stub) routes: `/api/auth/phone/{send,verify}`, `/api/auth/logout` (new), `/api/me`, `/api/me/volunteer-settings`, `/api/categories`, `/api/notifications(/read)`, `/api/reports`, `/api/blocks`. Worker registers all 7 jobs (stubs in `lib/{matching,history,events,support}/jobs.ts`). Seed runner with format + `--check`. App shell: `<html data-*>` switches + temporary `/logowanie` and `/`. typecheck, lint, build green; sign-in → switches checked in the browser.
  - 19:20 — Swapped Vercel AI SDK (`ai`, `@ai-sdk/anthropic`) for `@anthropic-ai/sdk` (decision #23, PROJECT.md §8/§11 updated, agent specs regenerated).
  - 18:55 — Base on `main`: Next 16.5 + TS + Tailwind 4 + shadcn (radix-nova, Lucide), deps installed (drizzle-orm, postgres, zod 4, better-auth, ai + @ai-sdk/anthropic (since replaced), swr, posthog-js, Atkinson font). `docker compose up -d` = pgvector pg17 on host port 5433; migration 0000 enables `vector`. `lib/env.ts` (zod, `serverEnv()` lazy + `clientEnv`), `db/index.ts` client, empty `db/schema.ts`, seed runner, worker loop with empty `worker/jobs.ts`, `/api/health`. typecheck, lint, build, migrate, seed, worker all checked locally.
- Next: answer Requests below; M4: AES-GCM shared phone is ready in `lib/crypto` (Matching decrypts `profiles.phone_enc` when `phone_shared`); M8 reset-demo script (= `pnpm db:seed`).
- Blocked by:
- Requests (from others → me):
- Notes for others:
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
  - 19:32 — **[MATCH] Embeddings:** `embed(texts, 'document' | 'query')` / `embedOne()` from `@/lib/ai/embed`, null when unavailable; build texts with `announcementEmbeddingText()` / `eventEmbeddingText()` so stored and query vectors match.

## Matching `[MATCH]`
- Done:
  - 19:45 — **Stubs on `main`:** every Matching route from §21 returns fixtures (`lib/matching/fixtures.ts`), behind `requireUser`, validated by the contracts: `POST /api/announcements`, `GET /api/announcements/{mine,nearby}`, `POST /api/announcements/:id/cancel`, `GET /api/suggestions`, `POST /api/suggestions/:id/dismiss`, `GET/POST /api/connections`, `GET /api/connections/:id`, `POST /api/connections/:id/{accept,decline,cancel,share-phone}`, `GET/POST /api/messages`. Client: `lib/api/matching.ts`.
- Next: real announcements (create/mine/nearby/cancel + embedding), then scoring §9, `buildSuggestions`, suggestions, connections, chat.
- Blocked by:
- Requests:
- Notes for others:
  - 19:45 — **[UI]** Use `lib/api/matching.ts` (`createAnnouncement`, `getNearbyAnnouncements`, `getSuggestions`, `offerHelp`, `acceptConnection`, `sharePhone`, `getMessages(connectionId, after)`, …). Stubs ignore the DB: ids are fixed fixture UUIDs, so any id works for connection actions until the real routes land. Chat: poll `getMessages` every 2–3 s with `after` = last `createdAt`.

## Events & history `[EVT]`
- Done:
- Next: stubs for all Events & history routes
- Blocked by: C1
- Requests:
- Notes for others:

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
