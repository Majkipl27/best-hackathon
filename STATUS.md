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
- [ ] C1 — contracts frozen, stubs for all routes on `main`, fresh clone runs
- [ ] C2 — senior publishes an announcement from the interview
- [ ] C3 — volunteer gets a suggestion and reaches the chat
- [ ] C4 — full core loop incl. events (feature freeze)

## Foundation `[FND]`
- Done:
  - 19:20 — Swapped Vercel AI SDK (`ai`, `@ai-sdk/anthropic`) for `@anthropic-ai/sdk` (decision #23, PROJECT.md §8/§11 updated, agent specs regenerated).
  - 18:55 — Base on `main`: Next 16.5 + TS + Tailwind 4 + shadcn (radix-nova, Lucide), deps installed (drizzle-orm, postgres, zod 4, better-auth, ai + @ai-sdk/anthropic (since replaced), swr, posthog-js, Atkinson font). `docker compose up -d` = pgvector pg17 on host port 5433; migration 0000 enables `vector`. `lib/env.ts` (zod, `serverEnv()` lazy + `clientEnv`), `db/index.ts` client, empty `db/schema.ts`, seed runner, worker loop with empty `worker/jobs.ts`, `/api/health`. typecheck, lint, build, migrate, seed, worker all checked locally.
- Next: M1 rest: schema §7, `lib/types.ts` + `lib/contracts/` from §21, Better Auth phone OTP, `requireUser`, response helpers, job registry entries, app shell.
- Blocked by:
- Requests (from others → me):
- Notes for others:
  - 19:20 — [AI] Use `@anthropic-ai/sdk` only, inside `lib/ai/provider.ts`. Structured output: `client.messages.parse()` + `zodOutputFormat` (`@anthropic-ai/sdk/helpers/zod`). No forced `tool_choice` on 5.5 models (400).
  - 18:55 — Cache Components is on (Next 16 default). A GET route handler that reads the DB must call `await connection()` from `next/server` first, otherwise Next tries to prerender it at build. Server env: `serverEnv().X`, never `process.env` directly.

## AI & voice `[AI]`
- Done:
- Next: stubs for `/api/interview`, `/api/announcements/parse`, `/api/connections/[id]/draft-intro`
- Blocked by: C1
- Requests:
- Notes for others:

## Matching `[MATCH]`
- Done:
- Next: stubs for all Matching routes
- Blocked by: C1
- Requests:
- Notes for others:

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
