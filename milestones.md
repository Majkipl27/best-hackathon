# milestones.md (v3: seniors only, AI interview for seniors)

> Coding ends **24 h after the official start**; nothing changes after that. Shift the "→ +N h" offsets to real clock times.
> **Screens:** each agent builds the screens for its own API (split decided at 20:18, details in `STATUS.md` → „UI screens split"). UI keeps onboarding, home, profile, layout, nav and the shared components.
> Tags: `[FND]` Foundation · `[AI]` AI & voice · `[MATCH]` Matching · `[EVT]` Events & history · `[UI]` UI · `[PITCH]` Pitch & data.
> Rule: every milestone ends merged on `main` and runs from a fresh clone (`docker compose up` + migrate + seed).
> Public repo before presentations, all code written here, 7-min presentation.

---

## M0 — Plan locked (v3)
- [x] `[ALL]` Seniors only, phone sign-up, AI interview for seniors, suggestions without spam, events + proposals (PROJECT.md §18)
- [x] `[ALL]` Re-run `python3 tools/split_agents.py`; delete any old `agents/points.md`
- [x] `[ALL]` Assign people/agents to workstreams (§19); start agents in the order of §22 with the prompts in `agents/PROMPTS.md`

## M1 — Skeleton & contracts (→ +2 h)
- [x] `[FND]` Next.js + TS + Tailwind + shadcn repo, `.env` in `.gitignore` in the first commit
- [x] `[FND]` `docker-compose.yml` (`pgvector/pgvector:pg17`, app, worker), `.env.example`
- [x] `[FND]` Drizzle schema for §7 + migrations (`create extension vector`, unique indexes, HNSW on embeddings)
- [x] `[FND]` Better Auth **phone number + OTP only** (decision #27), fake code `000000` behind `PhoneVerifier`, phone stored as HMAC
- [x] `[FND]` `lib/types.ts` + `lib/contracts/` (zod) exactly from PROJECT.md §21, `lib/env.ts` → **contracts frozen** (checkpoint C1)
- [x] `[FND]` `requireUser` / `requireOrgMember`, response helpers `{ data } | { error }`, `STATUS.md` with a section per agent
- [x] `[FND]` Seed runner `pnpm db:seed`; README "3 commands"; `worker/jobs.ts` registry with all jobs from §21 pointing to stub functions in `lib/<area>/jobs.ts`
- [x] `[FND]` App shell with routes for all three presets; `worker` service (empty loop)
- [x] `[PITCH]` Help categories (~12, §7) + seed: ~12 seniors, ~15 volunteers with histories, 2 orgs, ~8 events (incl. past editions), ~10 open announcements, finished helps with thanks, 2 proposals
- [ ] `[AI]` Anthropic key check (Sonnet 5.5 / Haiku 5.5) via `lib/ai/provider.ts`: agent writes the check command, a human runs it (CLAUDE.md, no real AI calls by agents); embedding provider decided in `lib/ai/embed.ts`
- [x] `[AI]` **Stubs first:** `/api/interview`, `/api/announcements/parse`, `/api/connections/[id]/draft-intro` returning fixtures + `lib/api/ai.ts`
- [x] `[MATCH]` **Stubs first:** all Matching routes from §21 returning fixtures + `lib/api/matching.ts`
- [x] `[EVT]` **Stubs first:** all Events & history routes from §21 returning fixtures + `lib/api/events.ts`
- [x] `[AI]` `lib/voice/`: `useSpeechInput()` (SpeechRecognition `pl-PL`) and `speak()` (speechSynthesis, Polish voice) with feature detection
- [x] `[UI]` **Design system first** (§12): `data-preset` / `data-theme` / `data-font`, tokens, Atkinson Hyperlegible Next, Lucide; settings in profile + cookie
- [x] `[UI]` `/design-system` page (grows with components); `lib/copy/pl.ts` incl. texts for every `NotificationKind`
- [x] `[UI]` PostHog: EU, cookieless, no identify, **session recording off**, flag `default-preset`

**Done when:** fresh clone → 3 commands → sign in with a phone number and `000000` → shell that switches preset, theme and font size.

## M2 — Onboarding (→ +4 h)
- [ ] `[UI]` First screen: „Aa / Większe litery", „Potrzebuję pomocy" / „Chcę pomagać"; phone + code; age range → preset offer with side-by-side preview; first name + district
- [ ] `[PITCH]` Screen `app/(main)/profil/pomagam/` — volunteer setup form: category chips, availability, distance, suggestion frequency, urgent/phone help toggles
- [ ] `[AI]` Pre-compute seed embeddings and commit them with the seed (agent writes the script, a human runs it with the key)

**Done when:** a senior (Prosty) and a volunteer (Młody) each reach their home screen.

## M3 — Senior interview & announcements (→ +8 h) — checkpoint C2 at the end
- [x] `[AI]` `/api/interview` (Sonnet, streaming): persona and rules from §8, max ~6 questions, safety rules (no health/money/address, 112 on emergencies) — no streaming yet (optional in §21)
- [x] `[AI]` `/api/interview/finish` → 2–3 announcement cards with evidence (+ event matches, optional proposal) — done as `POST /api/interview { sessionId }` without an answer
- [x] `[AI]` Opening question → `address_form`; `support_topic` / `immediate_danger` classification (no AI-written phone numbers)
- [x] `[AI]` Interview session ends on `support_topic` (server refuses further turns); threshold: only serious situations, mere mentions don't end it; test set of 10–15 sentences in `lib/ai/__tests__/`
- [x] `[AI]` All model calls through `lib/ai/provider.ts` (swappable provider)
- [x] `[AI]` Screen `app/(main)/rozmowa/wsparcie/` — fixed support screen: „Czy chcesz, żeby zadzwonił do Pani/Pana ktoś z fundacji…?" + „Nie chcesz czekać?" list from `support_resources` (incl. MOPS) + „Zadzwoń 112"; fixed warm sentence at the top (read aloud); honest call-back time; „To nie o to chodziło" → category tiles; 24/7 lines first outside working hours
- [x] `[EVT]` `support_contacts` → routed only to a foundation whose `support_topics` include the topic (never to volunteers); `due_at` from the foundation's response time; worker reminder + escalation to the city coordinator; seeded foundations with topics, hours and response time; `pnpm org:add` admin script
- [x] `[PITCH]` Seed `support_resources` with checked numbers and hours
- [x] `[AI]` `/api/announcements/parse` (Haiku) for custom announcements; 8 s timeout → category tiles fallback
- [x] `[AI]` Screen `app/(main)/rozmowa/` — interview in voice mode: question in big text + read aloud, big „Mów" / „Powtórz" / „Wycisz", editable transcript, „Wystarczy"
- [x] `[AI]` Suggested announcement cards with „Opublikuj" / „Zmień" (in `rozmowa/`); screen `app/(main)/ogloszenia/nowe/` — custom announcement
- [x] `[MATCH]` Screens `app/(main)/ogloszenia/` (except `nowe/`) — my announcements, „Ogłoszenia w okolicy", announcement status/details
- [x] `[MATCH]` `/api/announcements` create/list nearby/cancel + embedding on save

**Done when:** Halina talks by voice and publishes a suggested announcement with one tap.

## M4 — Suggestions & connect (→ +12 h) — checkpoint C3 at the end
- [x] `[MATCH]` Scoring (§9) incl. history_score and same_senior + tests on seed data
- [x] `[MATCH]` Suggestion job (worker): batches, frequency limits, max 3 volunteers per round, no repeats; `suggestions` table; Haiku reason sentence (template fallback)
- [x] `[MATCH]` `/api/suggestions` (list, dismiss); „Ogłoszenia w okolicy" list
- [x] `[MATCH]` offer / accept / decline / cancel / share-phone
- [x] `[AI]` AI-drafted first message for the volunteer (editable)
- [x] `[MATCH]` Screens `app/(main)/rozmowy/` — „Chętnie pomogę" with drafted intro, senior's big accept/decline, chat (polling), „Udostępnij numer telefonu", meeting tips (read aloud in voice mode); suggestions widget in `components/matching/` for the volunteer home
- [ ] `[UI]` Volunteer home `/` with Matching's suggestions widget + „Ogłoszenia w okolicy" link
- [x] `[FND]` Shared phone AES-GCM encrypted; report + block
- [ ] `[ALL]` **Hallway test** with 2–3 people from other teams (one plays a senior in Prosty + voice + A++)

**Done when:** Kuba gets one suggestion with a personal reason and reaches a chat with Halina.

## M5 — After the help + history (→ +14 h)
- [x] `[EVT]` `/confirm` (ok | problem + note + duration), both-sides logic; wording from §17
- [x] `[EVT]` `/thanks` (one per connection, message or voice transcript) + one reminder after 24 h
- [x] `[EVT]` History view + `/api/history/:userId` (helps + event helping, totals)
- [x] `[EVT]` Screen `app/(main)/potwierdz/` — confirmation, „Dziękuję" (tap or message/voice)
- [ ] `[PITCH]` Screen `app/(main)/historia/` — volunteer history

**Done when:** the finished help shows up in Kuba's history with Halina's thank-you.

## M6 — Events & proposals (→ +17 h) — checkpoint C4, **MVP feature freeze after this**
- [x] `[EVT]` `/api/events` list/details, signup/cancel (participant or helper), capacity + waitlist, `needs_companion` → linked announcement
- [x] `[EVT]` `/api/event-proposals` submit (voice/text, `can_lead`)
- [x] `[MATCH]` Event invitations for volunteers in the suggestion job (helped at the same org / similar event)
- [x] `[EVT]` Worker reminders: event day before, meeting 2 h before, confirmation prompt after, waitlist promotion
- [x] `[EVT]` Screens `app/(main)/wydarzenia/` — events list („Ten tydzień / Później"), details with accessibility info, one-tap „Zapisz się", „Potrzebuję towarzystwa", **„Podaj dalej"** (Web Share API + big QR), „Zaproponuj wydarzenie"
- [ ] `[UI]` Prosty home `/` (with Events' teaser widget from `components/events/`): 3 tiles „Porozmawiajmy / Potrzebuję pomocy", „Wydarzenia", „Moje sprawy"

**Done when:** the full core loop (§0) runs end-to-end from a fresh clone.

## M7 — Stretch (→ +19 h, in order)
- [ ] `[EVT]` Organization panel: create/edit events, review proposals
- [ ] `[EVT]` Event calendar view
- [ ] `[EVT]` Printable history („Zestawienie z aplikacji — nie jest zaświadczeniem")
- [ ] `[EVT]` Support queue view for reports

## M8 — Polish & hardening (→ +22 h)
- [ ] `[UI]` Plain-language copy pass (incl. the after-help question wording); loading/empty/error states everywhere
- [ ] `[UI]` Accessibility pass (§12.5): axe on main screens × 3 themes + Prosty, keyboard-only core loop, screen-reader check, A++ + 200 % zoom at 320 px
- [ ] `[UI]` Fix everything from the hallway test
- [ ] `[AI]` Remove the API key and check the demo survives on fallbacks; test speech in the venue noise with the headset
- [x] `[FND]` Reset-demo script (`pnpm db:reset-demo`)
- [ ] `[FND]` Fresh-clone test on a second laptop
- [ ] `[ALL]` Bug bash, blockers only

**Done when:** the demo runs 3× in a row without a glitch.

## M9 — Pitch (→ end)
- [ ] `[PITCH]` Slides (same tokens/font as the app): problem · market (incl. Warsaw platform) · 4-point angle · live demo · age-adaptive UI + PostHog · safety & privacy · funding & growth · theme fit · repo link
- [ ] `[PITCH]` Map each slide to the judging criteria (§15)
- [ ] `[PITCH]` Backup video of the full flow
- [ ] `[ALL]` Rehearse the 7-min script twice (two Chrome profiles logged in, headset mic, demo DB reset)
- [ ] `[FND]` Secrets check of git history → make repo **public** → check it opens without login
