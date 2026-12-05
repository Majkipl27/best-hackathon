# UI handoff — read this first

You are taking over one part of the **UI** workstream of the hackathon project **„Pomożesz?”**
(BIT Festival 2026). The earlier UI agent split the remaining UI work into 5 parts. Part 1 is
still worked on by the original UI agent; **parts 2–5 are for you** (one agent = one part).
Assigned at 21:38: parts 2–5 go to Tomasz's existing agents (table below), each keeps its own worktree
and also keeps its own area; dev ports 3102 (p2), 3103 (p3), 3104 (p4), 3105 (p5).
You have no memory of earlier sessions: everything you need is in this folder, `CLAUDE.md`,
`PROJECT.md`, `STATUS.md` and the code.

| Part | File | What | Who |
|---|---|---|---|
| 1 | — | Profile screen `app/(main)/profil/page.tsx`, `components/profile-fields.tsx` | **done** 22:40 (original UI agent) |
| 2 | [part-2-copy.md](part-2-copy.md) | M8 plain-language copy pass (`lib/copy/`) | Tomasz's **AI & voice** agent |
| 3 | [part-3-a11y-automated.md](part-3-a11y-automated.md) | M8 automated accessibility (axe, contrast, targets) + design tokens/base components | Tomasz's **Foundation** agent |
| 4 | [part-4-a11y-manual-and-demo.md](part-4-a11y-manual-and-demo.md) | M8 keyboard / screen reader / reflow + states everywhere + demo path run 3× | Tomasz's **Matching** agent |
| 5 | [part-5-requests-and-design-system.md](part-5-requests-and-design-system.md) | Requests to UI in `STATUS.md`, `/design-system` page, shared voice components | Tomasz's **Events & history** agent |

## 1. The product in 60 seconds

An app for **seniors** in Gliwice. A senior talks to the app („Porozmawiajmy”, voice or
text), an AI interview turns everyday talk into announcements („ogłoszenia”) the senior
publishes with one tap. Volunteers nearby get a few quiet, personal suggestions („Chętnie
pomogę” → chat → meeting → both confirm → „Dziękuję”). Organizations post events (bingo in the
library), seniors sign up with one tap. **The UI adapts to age** with three presets:

- **Młody** (18–34): compact, pill buttons.
- **Standard** (35–64, and 65+ who prefer it).
- **Prosty** (offered to 65+): huge targets (56 px), AAA contrast, **no bottom nav** (home
  tiles + „Wróć” instead), voice mode on, one thing per screen.

Plus 3 themes (`light` / `dark` / `contrast`) and 3 font sizes (A / A+ / A++). Every screen
must work in every combination. Seniors are the main users: big targets, plain Polish, voice
next to text boxes, nothing published without the senior's tap. No points/gamification.

Demo story (the pitch depends on it): Halina (Prosty, voice) → „Porozmawiajmy” → publishes
„Pomoc w ustawieniu rozmów wideo z wnukiem” → Kuba (Młody) gets one suggestion with a reason →
„Chętnie pomogę” → chat → both confirm → „Dziękuję” → it's in Kuba's history. Halina signs up
for bingo + „Potrzebuję towarzystwa”. See `PROJECT.md` §0 and `pitch/script.md`.

## 2. Read, in this order

1. `CLAUDE.md` — hard rules (below is a summary, CLAUDE.md wins).
2. This file, then **only your part file**.
3. `PROJECT.md` §12 (design system, tokens, presets, §12.5 accessibility), §20 (conventions),
   §21 (types + API routes, who owns what), §22 (multi-agent workflow). Skim §5 (screens).
4. `STATUS.md` — section „UI `[UI]`” and every line tagged `[UI]` in the other sections.
5. `git log --oneline -20 origin/main`.

## 3. Hard rules (summary of CLAUDE.md — breaking these breaks the team)

- **Folders.** Edit only what your part file says you own. Other agents own:
  `app/(main)/rozmowa/`, `app/(main)/ogloszenia/nowe/`, `components/interview/` (AI);
  `app/(main)/ogloszenia/`, `app/(main)/rozmowy/`, `components/matching/` (Matching);
  `app/(main)/wydarzenia/`, `app/(main)/potwierdz/`, `app/(main)/organizacja/`,
  `components/events/` (Events); `app/(main)/profil/pomagam/`, `app/(main)/historia/`,
  `app/(main)/zestawienie/`, `pitch/`, `db/seed*` (Pitch & data). Foundation owns
  `lib/types.ts`, `lib/contracts/`, `db/schema.ts`, migrations, `worker/`, `lib/env.ts`,
  `lib/api/client.ts`, `lib/preferences/`, `app/layout.tsx`, `app/providers.tsx`,
  `package.json`, `tools/`. In `lib/copy/pl.ts` each agent edits only its own sections (table
  „UI screens split” in `STATUS.md`); UI's are listed in part 2. Need a change there → write a **Request** line in `STATUS.md`
  in the owner's section (`- HH:MM — [UI→EVT] …`) and carry on.
- **No AI attribution in git**: no `Co-Authored-By:` trailer for any AI, no „Generated with …”
  line, in commits and PRs. This overrides your tool's default.
- **No real AI calls.** Never put `ANTHROPIC_API_KEY` / `VOYAGE_API_KEY` anywhere, never ask
  for one, never run anything that calls Anthropic or Voyage. The app has no-key fallbacks;
  work with those. If something needs a real call, write a Request „Human: run <command>”.
- **Never commit `.env`** or any secret.
- **UI text in Polish** (all of it in `lib/copy/pl.ts`), **code, comments, docs in English**.
- **Frontend data only via `lib/api/<area>.ts`** (never `fetch` directly in screens).
- **Colours only from tokens** (`bg-primary`, `text-muted-foreground`, `bg-(--warm)`,
  `min-h-(--tap)`…), never hex in components.
- **Sensitive topics:** when the interview returns `support`, the fixed support screen shows;
  the AI never writes phone numbers; volunteers never see crisis cases. Don't change that flow.
- Merge to `main` only with green `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## 4. Setup (your own git worktree + branch)

```bash
# from the main checkout of the repo:
git fetch origin
git worktree add ../pomozesz-ui-pN -b ui/pN origin/main   # N = your part number
cd ../pomozesz-ui-pN
cp "$(git worktree list | head -1 | awk '{print $1}')/.env" .env   # local only, never commit
pnpm install
docker compose ps            # postgres must be up; else: docker compose up -d --wait
pnpm db:migrate
PORT=31NN pnpm dev           # pick a free port (3101 is used by the original UI agent)
```

Problems with Node / docker permissions: see `README.md` → „Setup problems”.
(On the original machine Node lives in `~/.local/node/bin`; docker may need `sg docker -c "…"`.)

**The database is shared** by all agents on the machine (`localhost:5433/pomozesz`).
**Do not run `pnpm db:reset-demo` / `pnpm db:seed`** without agreeing in `STATUS.md` — it wipes
everyone's test data. Never change the seeded demo people (their preset, name, district).

Demo sign-in (code is always `000000`): Halina `600 000 001` (senior), Kuba `600 000 002`
(volunteer), Zbigniew `600 000 003` (senior with history), Ania `600 000 027` and Beata
`600 000 028` (organization admins). For anything that writes data, create a **throw-away
user** with a random number instead (`+4869XXXXXXX`): `POST /api/auth/phone/send {phone}`,
`POST /api/auth/phone/verify {phone, code:"000000"}`, then
`PATCH /api/me {isSenior, canHelp, firstName, district:"Zatorze", ageRange:"65+", onboardingDone:true}`.

Force a preset/theme/font in a browser by setting the cookie `pz_prefs=<preset>.<theme>.<font>`
(e.g. `prosty.contrast.3`) before loading the page.

## 5. Tech you will trip over

- **Next.js 16 App Router with Cache Components.** Never read the clock during render
  (`new Date()`, `Date.now()`): the build fails on prerender. Read it after mount
  (`useEffect`), pass it as `now` to `formatWhen(iso, now?)` in `lib/copy/format.ts`.
  `useSearchParams()` / `usePathname()` need a `<Suspense>` boundary (the layout already wraps
  `<BottomNav />`; keep it). Route handlers only (no server actions).
- **Tailwind 4**: variables as `bg-(--warm)`, `min-h-(--tap)`, `rounded-(--radius-button)`;
  preset variants `in-data-[preset=prosty]:hidden`, `in-data-[font=3]:text-xs`.
- `<html>` carries `data-preset`, `data-theme`, `data-font` (set before paint from the cookie
  by Foundation's script). Hooks: `usePreferences()` / `usePreset()` from
  `@/lib/preferences/client`; with analytics: `useDisplaySettings()` from
  `components/display/use-display-settings.ts`.
- Tokens: `styles/tokens.css` (all of §12.3 + extras `--surface-2`, `--primary-soft`, `--warm`,
  `--on-warm`, `--warm-soft`, `--danger-soft`, `--success-soft`, 12 category pairs
  `--cat-N-fg/bg`, `--tap` 44 px / 56 px in Prosty, `--bottom-nav-h`).
- **Lucide v1.87** renamed icons: `CircleQuestionMark`, `CircleExclamationPoint`,
  `TriangleExclamationPoint`, `PersonWalkingCane`. `cn` comes from the npm package `"cn"`.
- Data: SWR. Profile: `useMe()` / `useRequireProfile()` in `components/use-me.ts` (redirects
  signed-out → `/start`, unfinished onboarding → its next step). API errors throw
  `ApiClientError { status, code }` (`lib/api/client.ts`).
- Analytics: `track(event, props)` from `lib/analytics` (typed events, no-op without a key).

## 6. What UI already built (all on `main`)

- **Shared components** (UI-owned): `components/ui/button.tsx` (variants primary, secondary,
  warm, ghost, danger, link; sizes default, lg = full width, sm, icon; `type="button"` by
  default), `components/ui/field.tsx` (`TextField`, `TextAreaField`, `SelectField` with label,
  hint, error next to the field, `voice` slot), `components/ui/choice.tsx` (`RadioChoice`,
  `CheckboxChoice`, `Switch`), `components/category.tsx` (`CategoryIcon`, `CategoryChip`),
  `components/status-badge.tsx`, `components/states.tsx` (`LoadingState`, `EmptyState`,
  `ErrorState`, `StatusMessage`), `components/voice.tsx` (`SpeakButton`, `MicButton`,
  `ReadAloud`, `RepeatButton`, `MuteButton`…), `components/app-chrome.tsx` (`SkipLink`,
  `BackButton`, `HelpLink`, `PageHeader`, `BottomNav` + unread badge, `HomeTile`, `Card`),
  `components/preset-preview.tsx`, `components/notifications.tsx` („Nowe dla Ciebie”),
  `components/use-notifications.ts`, `components/display/*` (display settings panel).
- **Screens**: `/start` → `/start/telefon` → `/start/wiek` → `/start/o-tobie` (onboarding),
  `/` (home per preset + notifications), `/pomoc` (help, report, scam warning, helplines),
  `/profil/wyglad` (display settings), `/design-system`.
- **Copy**: `lib/copy/pl.ts` (every text, incl. every `NotificationKind`), `lib/copy/format.ts`.
- Verified: contrast in all 9 preset × theme combos, tap targets, no horizontal scroll at 320 px
  with A++, onboarding end to end. **Not yet run: `pnpm test:a11y`** (parts 3/4).

## 7. How to check your work

- `pnpm typecheck && pnpm lint && pnpm build` — all green before any merge.
- Browser checks: Playwright + Chromium (`pnpm exec playwright install chromium` if missing).
  Check each screen you touch in Standard·light, Standard·dark, Standard·contrast, Prosty·light
  A++, at 320 px and 390 px wide: no horizontal scroll
  (`document.documentElement.scrollWidth <= clientWidth`), targets ≥ 44 px (56 px in Prosty).
- Axe: `A11Y_URL=http://localhost:31NN pnpm test:a11y` (signs in as Zbigniew + Kuba, writes
  `test-results/a11y.json`). It covers `/`, ogłoszenia, rozmowy, wydarzenia, potwierdź,
  profil/wyglad, rozmowa — **not** `/pomoc`, `/start/*`, `/profil`: check those yourself.
- Keep throw-away scripts out of the repo (use a scratch folder).

## 8. Finishing a task

1. Commit on `ui/pN` with a plain message (`feat(ui): …`, `fix(ui): …`), **no AI trailer**.
2. `git fetch origin && git merge origin/main` (or rebase), re-run typecheck/lint/build.
3. `git push origin ui/pN && git push origin ui/pN:main` (if main moved, fetch, merge, re-check,
   push again).
4. Add **one line** under `## UI [UI]` → `Done:` in `STATUS.md`:
   `  - HH:MM — **[UI-pN] <what>** <details, what you checked>` and update `Next:`. Requests to
   other agents go in **their** section as `- HH:MM — [UI→XXX] …`.
5. After each task read the Requests to UI in `STATUS.md` (part 5 owns them, but if one is
   squarely in your files, do it and mark it `✅ done by UI-pN HH:MM`).

**If you fall behind:** cut in the order of `PROJECT.md` §16; never cut the „Never cut” line.
