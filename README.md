# Pomożesz?

Hackathon project (BIT Festival 2026). An app for seniors: a voice conversation with AI turns everyday talk into one-tap announcements, volunteers nearby get personal suggestions, organizations post events. The plan lives in [PROJECT.md](PROJECT.md); agents start from [CLAUDE.md](CLAUDE.md).

## Run it (fresh clone)

Needs Node 24, pnpm (`corepack enable`) and Docker.

```bash
pnpm install && cp .env.example .env
docker compose up -d
pnpm db:migrate && pnpm db:seed
pnpm dev
```

App: http://localhost:3000, DB check: http://localhost:3000/api/health. Worker: `pnpm worker` in a second terminal (`WORKER_FAST=1 pnpm worker` runs every job every 30 s for the demo).

Sign in at http://localhost:3000/logowanie with any phone number and the demo code **000000**. Seeded people sign in with the phone numbers in `db/seed-data/people.json`.

### Setup problems

- **No Node / pnpm:** install Node 24 (e.g. `nvm install 24`, or the tarball from nodejs.org unpacked to `~/.local/node` and added to `PATH`), then `corepack enable` for pnpm.
- **`docker compose` says "permission denied" on `/var/run/docker.sock` (Linux):** your user is not in the `docker` group. Run `sudo usermod -aG docker $USER`, then log out and back in (or `newgrp docker`). Without Docker, any Postgres 17 with the `vector` extension works: point `DATABASE_URL` at it.
- **Times:** seed dates are computed in Europe/Warsaw whatever the machine's time zone; the app and worker containers run with `TZ=Europe/Warsaw`.

The values in `.env.example` are for local development only. AI and PostHog keys are optional: the app starts without them.

Everything in containers instead (app on port 3000): `docker compose --profile full up -d --build`.

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` / `build` / `start` | Next.js |
| `pnpm typecheck` | route types + `tsc --noEmit` |
| `pnpm lint` | ESLint (Next + full jsx-a11y recommended set) |
| `pnpm format` / `format:check` | Prettier with the Tailwind class sorter |
| `pnpm test` | Vitest (`**/__tests__/**/*.test.ts`) |
| `pnpm test:a11y` | every screen (signed out, onboarding with a throw-away number, senior Zbigniew, volunteer Kuba, org admin Beata) × Standard light / dark / contrast + Prosty light A++ / dark / contrast A++: axe WCAG 2.2 A/AA, AAA contrast in Prosty and contrast, tap targets ≥ `var(--tap)`, visible focus ring. Needs the app running on seeded data (`A11Y_URL`, default `http://localhost:3000`); `A11Y_ONLY=/start` / `A11Y_VARIANTS=prosty·dark` narrow it. Report in `test-results/a11y.json`. Browser: Playwright's Chromium (`pnpm exec playwright install chromium`) or the installed Chrome / Edge |
| `pnpm db:generate` | Drizzle migration from `db/schema.ts` |
| `pnpm db:migrate` | apply migrations (`0000` enables pgvector) |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm db:reset-demo` | migrate, then wipe and reload the seed: the demo reset before every rehearsal |
| `pnpm db:seed` | **wipe the DB** and load `db/seed-data/*.json` (= demo reset); `--check` only validates the files |
| `pnpm worker` | job runner (`worker/jobs.ts`) |

## Seed data

`db/seed-data/*.json` (Pitch & data) follows the zod schemas in [db/seed/format.ts](db/seed/format.ts): rows point at each other by readable keys (`"senior": "halina"`), dates are relative to seeding (`"day": 3, "time": "17:00"`), and every key becomes a stable UUID, so links stay the same across reseeds. A tiny complete example lives in [db/seed/example/](db/seed/example/): `SEED_DATA_DIR=db/seed/example pnpm db:seed`. Without `categories.json` the 12 default categories from PROJECT.md §7 are used.

## Code map

| Where | What |
|---|---|
| `lib/types.ts`, `lib/contracts/` | API types and zod schemas for every route (PROJECT.md §21); a compile-time check keeps them equal |
| `lib/http/` | `handle()`, `ok(schema, data)`, `parseBody/parseQuery/parseId`, `ApiError` helpers for route handlers |
| `lib/auth/` | `requireUser(req)`, `getCurrentUser()`, `requireOrgMember()`, phone normalization, fake OTP verifier; Better Auth config in `better-auth.ts` (used only inside lib/auth) |
| `lib/crypto/` | phone HMAC, AES-256-GCM `encrypt` / `decrypt` |
| `lib/api/client.ts` | `apiGet` / `apiSend` for the typed clients in `lib/api/<area>.ts` |
| `lib/notifications/service.ts` | `notify(userId, kind, params)` for every area |
| `lib/preferences/` | `<html data-preset data-theme data-font>`, `usePreferences()`, `usePreset()` |
| `worker/jobs.ts` | job registry; bodies in `lib/<area>/jobs.ts` |

## Stack

Next.js 16 (App Router, Cache Components on) · TypeScript · Tailwind 4 · shadcn/ui (Radix, Lucide) · PostgreSQL 17 + pgvector in Docker (host port 5433) · Drizzle · Better Auth (phone number + OTP) · Anthropic SDK (`@anthropic-ai/sdk`) · zod · SWR · PostHog · Atkinson Hyperlegible Next.

Rules for who owns which folder: PROJECT.md §20 and §11.
