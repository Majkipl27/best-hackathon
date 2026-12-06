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
| `pnpm demo:check` | is this machine ready for the demo: Node, `.env`, migrations, demo seed, app up, Halina / Kuba sign in, data present (`DEMO_URL`, default `http://localhost:3000`) |
| `pnpm secrets:check` | scan the whole git history on origin for keys, tokens, private keys and `.env` files |
| `pnpm demo:record` | record the backup demo video with Playwright into `pitch/video/` (app running **without** AI keys; needs `ffmpeg` on PATH, e.g. `brew install ffmpeg`) |
| `pnpm ai:check-key` · `pnpm ai:smoke` · `pnpm ai:seed-embeddings` | **humans only, real AI calls with the keys in `.env`:** one tiny call per model; the shared sentence set through the real prompts (`docs/real-ai-test.md`); embed the seed into `lib/ai/seed-embeddings.json` (commit it, then `pnpm db:reset-demo` loads it with no key) |
| `pnpm db:generate` | Drizzle migration from `db/schema.ts` |
| `pnpm db:migrate` | apply migrations (`0000` enables pgvector) |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm db:reset-demo` | migrate, then wipe and reload the seed: the demo reset before every rehearsal |
| `pnpm db:seed` | **wipe the DB** and load `db/seed-data/*.json` (= demo reset); `--check` only validates the files |
| `pnpm worker` | job runner (`worker/jobs.ts`) |

## Demo check on a fresh laptop

For the M8 fresh-clone test (and before every rehearsal). Needs Node 24, pnpm (`corepack enable`), Docker and Chrome.

1. Clone and set up (no AI keys needed; the app runs on fallbacks):

   ```bash
   git clone https://github.com/Majkipl27/best-hackathon.git pomozesz && cd pomozesz
   pnpm install && cp .env.example .env
   docker compose up -d --wait
   pnpm db:reset-demo
   ```

2. Start the app in one terminal (production build, like on stage) and the worker in a second:

   ```bash
   pnpm build && pnpm start
   ```

   ```bash
   WORKER_FAST=1 pnpm worker
   ```

3. In a third terminal: `pnpm demo:check`. Every line must say `PASS` (it checks Node, `.env`, migrations, the demo seed, the app, Halina and Kuba signing in, nearby announcements, events). A `FAIL` line says what to run.
4. By hand, in two Chrome profiles (or one normal + one incognito window):
   - **Senior:** http://localhost:3000/start → „Zaloguj się” → `600 000 001` → code `000000` → Halina's home in **Prosty** (3 big tiles, no bottom bar, „Dzień dobry, Pani Halino!”). „Porozmawiajmy” → answer 2 questions by typing (and once with „Mów” if the mic works) → „Wystarczy” → cards → „Opublikuj”.
   - **Volunteer:** `600 000 002` (Kuba, **Młody**: bottom bar) → home „Propozycja dla Ciebie” within ~30 s (worker) or „Ogłoszenia w okolicy” → „Chętnie pomogę” → „Wyślij”; Halina's home shows „Kuba chętnie pomoże” → accept → chat both ways.
   - **Looks:** `/profil/wyglad`: switch A / A+ / A++ and the dark and contrast themes; no sideways scrolling; text stays readable.
   - **Events:** `/wydarzenia` → „Bingo w bibliotece” → „Zapisz się” with „Potrzebuję kogoś do towarzystwa” → „Pokaż kod QR”.
5. Write what broke (screen, preset, what you did) in `STATUS.md` → your section → Notes for others, then `pnpm db:reset-demo` to start clean.

## Głos lektora na demo

**The demo runs in Microsoft Edge** (two profiles, headset mic, microphone allowed for localhost; steps in [docs/rehearsal.md](docs/rehearsal.md)). Chrome is the fallback.

`speak()` reads with the best Polish voice the browser has (`pickPolishVoice` in [lib/voice/pick-voice.ts](lib/voice/pick-voice.ts)). In dev the console logs the pick as `[voice] …`.

- **Edge:** the Microsoft natural voices („Microsoft Zofia Online (Natural)”, then Marek and Agnieszka) come first. They won the listening test.
- **Chrome:** „Google polski”. Both are online voices; without a network the same text is read again with the local system voice (Zosia on a Mac).
- **Mac with Chrome:** download the Polish **Premium** voice (or Enhanced if there is no Premium): System Settings → Accessibility → Spoken Content → System Voice → Manage Voices → Polish. „Zosia (Premium)” is local, beats „Google polski” and needs no Wi-Fi. Restart Chrome afterwards and check the `[voice]` line. Not yet confirmed: that Chrome lists a downloaded Premium voice (none was installed when this was tested). Safari does.

Pace is `SPEECH_RATE = 0.95` in [lib/voice/speak.ts](lib/voice/speak.ts), a little slower than the default; change it there.

**Speech input („Mów”)** listens in continuous mode and waits for slow speakers: it stops 2.5 s after the last recognised word (`SILENCE_MS` in [lib/voice/listen-session.ts](lib/voice/listen-session.ts)) or when „Zakończ mówienie” is pressed. Edge and Chrome end recognition on their own after a pause; the app starts it again and keeps the words heard so far (at most `MAX_RESTARTS = 3` restarts in a row with nothing new). The text only goes into the box; nothing is sent without „Wyślij”.

## Before going public

`pnpm secrets:check` scans every commit on origin for keys, tokens and `.env` files (values redacted). Steps and the last result: [docs/release-check.md](docs/release-check.md).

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
