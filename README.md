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

App: http://localhost:3000, DB check: http://localhost:3000/api/health. Worker: `pnpm worker` in a second terminal.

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
| `pnpm db:generate` | Drizzle migration from `db/schema.ts` |
| `pnpm db:migrate` | apply migrations (`0000` enables pgvector) |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm db:seed` | load `db/seed-data/*.json` |
| `pnpm worker` | job runner (`worker/jobs.ts`) |

## Stack

Next.js 16 (App Router, Cache Components on) · TypeScript · Tailwind 4 · shadcn/ui (Radix, Lucide) · PostgreSQL 17 + pgvector in Docker (host port 5433) · Drizzle · Better Auth · Vercel AI SDK + `@ai-sdk/anthropic` · zod · SWR · PostHog · Atkinson Hyperlegible Next.

Rules for who owns which folder: PROJECT.md §20 and §11.
