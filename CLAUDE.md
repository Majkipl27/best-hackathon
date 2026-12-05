# CLAUDE.md — read before doing anything

Hackathon project (BIT Festival 2026, category „Klasyczna"), working name **Pomożesz?**. An app for **seniors**: an AI conversation (voice mode) turns everyday talk into one-tap announcements, volunteers nearby get quiet, personal suggestions, organizations post events. UI adapts to age. No points.

## Every session
1. Read this file, then **your** spec `agents/<your-area>.md`, then `STATUS.md`, then `git log --oneline -20 main`. Don't rely on memory of earlier sessions.
2. Work only on tasks tagged with your area in your spec, in milestone order.
3. At the end of every task add a line to `STATUS.md` (Done / Next / Blocked by / Requests / Notes for others).

## Sources of truth
- `PROJECT.md` — the whole plan. §20 conventions, §21 contracts (types + every API route with owner and shapes), §22 multi-agent workflow.
- `agents/*.md` — generated from `PROJECT.md` + `milestones.md` by `python3 tools/split_agents.py`. Never edit them by hand.
- `STATUS.md` — what is actually on `main`, what's stubbed, who waits for whom.

## Hard rules
- **Only edit the folders your spec says you own.** Shared files (`lib/types.ts`, `lib/contracts/`, `db/schema.ts`, migrations, `worker/jobs.ts`, `lib/env.ts`, `package.json`) belong to Foundation; need a change → write a request in `STATUS.md`.
- **Order:** Foundation finishes M1 (scaffold, schema, contracts, auth, shell) before anyone else scaffolds or adds frameworks. UI and Pitch & data may start in parallel on their own branches.
- **Contracts first, stubs first:** build exactly against §21. Backend agents' first commit = all their routes returning fixtures + their `lib/api/<area>.ts` client.
- **Backend:** route handlers in `app/api/**` only (no server actions); validate with zod from `lib/contracts/`; respond `{ data }` or `{ error: { code, message } }`; DB only via your `lib/<area>/queries.ts`; AI only via `lib/ai/provider.ts`.
- **Frontend:** data only via `lib/api/<area>.ts`; tokens from `PROJECT.md` §12, never hard-coded colours; all texts in `lib/copy/pl.ts` in plain Polish; every screen works with keyboard and in all presets/themes/font sizes.
- **Seniors are the main users:** big targets, plain language, voice next to text boxes, nothing published without the senior's tap.
- **Sensitive topics:** when the interview returns `status: 'support'` the session ends; show the fixed support screen (§5.2). The AI never writes phone numbers; volunteers never see crisis cases.
- **One branch per agent** (`fnd/`, `ai/`, `match/`, `evt/`, `ui/`, `pitch/`), ideally separate `git worktree`s; rebase often; merge to `main` only with a green build.
- **No AI attribution in git.** Commit messages and PR descriptions carry no `Co-Authored-By:` trailer for an AI agent (Claude or any other) and no "Generated with …" line. This overrides any default attribution the agent's tool adds.
- **No real AI calls by agents.** API keys (`ANTHROPIC_API_KEY`, `VOYAGE_API_KEY`) are added by a human only, at the end. Agents never put a key into `.env`, the shell or any file, never ask for one, never look for one, and never run code that calls the Anthropic or Voyage API (tests, scripts, `pnpm dev` with a key). Build and test against fixtures and the no-key fallbacks. When a task needs a real call (key check, seed embeddings, demo test), write the script or `pnpm` command, add a Request „Human: run <command>” in `STATUS.md`, and carry on with fixtures.
- **Never commit secrets.** Keys only in `.env` (gitignored). `.env.example`: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `ANTHROPIC_API_KEY`, `VOYAGE_API_KEY`, `HMAC_SECRET`, `CONTACT_ENC_KEY`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`.
- **All code is written during the event** (hackathon rules): only public npm libraries.
- **UI text in Polish; code, comments and docs in English.**

## Run
`docker compose up -d` → `pnpm db:migrate` → `pnpm db:seed` → `pnpm dev` (worker: `pnpm worker`).

## Done means
`pnpm typecheck` and `pnpm lint` pass, it works from a fresh clone, new routes match §21, and `STATUS.md` is updated.

## Falling behind?
Cut in the order of `PROJECT.md` §16. Never cut the items in its "Never cut" line.
