# Agent spec: UI (`[UI]`)

> Generated from `PROJECT.md` and `milestones.md` by `tools/split_agents.py`. Don't edit by hand: change the source files and re-run.

**Your job:** All screens incl. the voice-mode interview screen, design system and `/design-system` page, presets (Młody / Standard / Prosty), themes, font size, PostHog, accessibility (WCAG 2.2 AA).

**You own:** `app/(main)/`, `app/design-system/`, `components/`, `styles/`, `lib/copy/`, `lib/brand.ts`, `lib/analytics/`

**Depends on:** Contracts in §21; backend agents ship stub routes first, so build against those.

**Start of every session:** read `CLAUDE.md`, this file, `STATUS.md` and `git log --oneline -20 main`. **End of every task:** add a line to `STATUS.md`.

**Rules:** only touch the folders you own (§11/§20). Never change `lib/types.ts`, `lib/contracts/`, the schema or `package.json` yourself; write a request in `STATUS.md` (§22). Build against the contracts in §21; backend agents ship stubs first. Commit small and often (the jury may check the git history).

---

## 0. Shared context (read this first, every agent)

**One-liner:** A city-wide app for **seniors**. A senior talks to the app (voice or text); an AI interview helps them notice what they could use help with, even if they think they need nothing, and turns it into a ready announcement („ogłoszenie") they publish with one tap. **Volunteers** nearby get a well-chosen suggestion („Pani Halina mieszka 600 m od ciebie, pomagałeś już z telefonem") and respond. Organizations post **events** like „bingo w bibliotece"; seniors sign up with one tap and can ask for a companion. The interface adapts to the user's age.

**Pitch sentence:** *„Senior nie musi wiedzieć, o co poprosić. Wystarczy, że porozmawia z aplikacją — a ona znajdzie mu sąsiada, który chętnie pomoże."*

**How it fits „Nie marnuj — podaj dalej":** volunteers' free time doesn't go to waste; at events seniors pass their knowledge on to younger generations; seniors pass events and the app on to other seniors („Podaj dalej" = share).

**Roles:**
- **Senior** (needs help): the main user. Can also choose to help others (e.g. an active 66-year-old helping an 85-year-old).
- **Wolontariusz**: only **responds** to seniors' announcements and helps at events. Never posts offers (volunteers don't know what seniors need; seniors do).
- **Organizacja** (foundation, library, senior club, city/OPS): creates events, reviews seniors' event proposals; partner for finding volunteers and seniors.
- The app is the **middleman** between all three. No foundation coordinator in the loop for MVP.

**Core loop (demo must show it):**
1. **Sign up with a phone number only** (OTP; fake code in the demo). Age range → the UI adapts (Prosty for 65+, offered, not forced).
2. **Senior talks to the app** (voice mode: the app reads questions aloud, the senior answers by speaking; typing always possible). AI interview → 2–3 suggested announcements → **one tap „Opublikuj"**. Or a **custom announcement** in one sentence.
3. **Volunteers get a suggestion**, not a flood: few, relevant, with a reason based on distance and their own history. They can also browse open announcements.
4. **„Chętnie pomogę" → senior accepts → chat**; phone number shared after both accept.
5. **After the help:** both confirm it happened (wording to be refined), the senior can send „Dziękuję", the help goes into the volunteer's **history** (date, type, time, thank-you) → future certificates via foundations.
6. **Events:** organizations create them; seniors sign up with one tap, can tick „Potrzebuję kogoś do towarzystwa", share with „Podaj dalej", and **propose** new events to organizations.

**MVP scope ✅:** seniors' announcements (AI interview + custom), volunteer responses, events, history; one city (Gliwice); free help only; no points or gamification. mObywatel verification, foundation badges and certificates are **future, pitch only** (no mock in the app).
**Stack ✅:** Next.js (App Router, TS) + Tailwind + shadcn/ui, PostgreSQL + pgvector in Docker, Drizzle, Better Auth (phone number + OTP only, decision #27), official Anthropic SDK (`@anthropic-ai/sdk`) with Claude Sonnet 5.5 / Haiku 5.5, embeddings via `lib/ai/embed.ts`, Web Speech API (speech-to-text + text-to-speech), PostHog (anonymous, no session recording). Runs locally with `docker compose up`; no hosting.
**Shared contract:** §21 → `lib/types.ts` + `lib/contracts/` (zod) + `db/schema.ts`, owned by Foundation, frozen after M1; changes only through the request process in §22. **Conventions:** §20. **Progress and hand-offs between agents:** `STATUS.md`.
**Language:** UI in Polish. Code, comments and docs in English.

---

# Your sections

## 4. Personas (also seed data, Gliwice)

- **Pani Halina, 78**: lives alone; grandson abroad; struggles with video calls; heavy shopping is hard; loves bingo; former seamstress (could teach sewing at an event). Says she „doesn't need anything".
- **Pan Zbigniew, 84**: walks with a cane; needs someone to go with him to the doctor.
- **Pani Krystyna, 71**: lonely since her husband died; would like company for walks; wants a reading club at the library (event proposal).
- **Pan Józef, 66 (senior who also helps)**: retired electrician, helps with small repairs.
- **Kuba, 21, student volunteer**: good with phones; wants a volunteering certificate for a scholarship.
- **Oksana, 34, volunteer**: helps with forms and offices.
- **Ania, coordinator at the fictional „Fundacja Razem Gliwice"**: creates events, reviews proposals.
- **Biblioteka Miejska**: „Bingo w bibliotece" every Wednesday, needs 2 volunteer helpers.

**Demo story:** Halina opens the app (Prosty), taps „Porozmawiajmy", answers by voice („Wnuk jest w Anglii, a ja nie umiem na tym telefonie do niego dzwonić…") → AI suggests „Pomoc w ustawieniu rozmów wideo z wnukiem" + „Pomoc z cięższymi zakupami raz w tygodniu" → she publishes the first with one tap. Kuba gets one suggestion: „Pani Halina, 600 m od ciebie, potrzebuje pomocy z rozmowami wideo. Pomagałeś już z telefonem." → „Chętnie pomogę" → chat → after the visit both confirm → „Dziękuję" → it appears in Kuba's history. Then Halina signs up for bingo + „Potrzebuję towarzystwa", and Kuba gets an invite: „W środę bingo w bibliotece — pomagałeś tam w zeszłym tygodniu."

## 5. User flows

### 5.1 Sign-up & onboarding
1. First screen: big „Aa / Większe litery", then „Potrzebuję pomocy" (senior) / „Chcę pomagać" (volunteer). A senior can turn on helping later in settings.
2. **Phone number only** → SMS code (fake `000000` in the demo). One phone = one account. No e-mail, no Google, no password.
3. Age range (18–34 / 35–64 / 65+) → default preset (§12.2). 65+ → „Chcesz prostszy widok?" with both versions side by side. Changeable in settings.
4. First name, district (never an exact address).
5. **Volunteer setup (no AI):** pick help categories with big chips, availability (rano / popołudnie / wieczór / weekend), how far they'll go, and **how often they want suggestions** (raz dziennie / kilka razy w tygodniu / tylko pilne).
6. **Senior:** lands on home; the first visit offers „Porozmawiajmy" (the interview), skippable.

### 5.2 Senior: discovering needs and announcing them (the key flow)
- **Opening:** the AI first asks how to address the person („Jak mam się do Pani/Pana zwracać — po imieniu, czy na przykład «Pani Halino»?"). Saved as `address_form` and used everywhere: interview, texts read aloud, reminders, and shown to the volunteer („Zwracaj się: Pani Halino").
- **„Porozmawiajmy" — AI interview, voice mode by default for Prosty:** the app reads each question aloud (speech synthesis, `pl-PL`), shows it in big text, and listens (speech recognition); a big „Mów" button and a text box as fallback. Warm, short questions about daily life, not about "needs": „Jak wygląda Pani/Pana zwykły dzień?", „Co ostatnio sprawiło kłopot?", „Z kim Pani/Pan najczęściej rozmawia?", „Czy jest coś, czego dawno Pani/Pan nie robił/a, a chciał(a)by?".
  - **The app never asks what the senior needs** („W czym pomóc?", „Czego Pani potrzebuje?"): seniors often don't know how to ask for help. It asks what has been hard lately or what they keep putting off, and finds the need in the answer. The same goes for the tiles („Z czym ostatnio jest trudno?") and the custom announcement.
  - **One need at a time.** When a difficulty comes up, the AI asks only for what is still missing to publish it — roughly when, on site or by phone, what exactly — at most 1–2 follow-ups per need, never something the senior already said, never health details, money or address.
  - **Closing question.** When a need is complete, the app (fixed wording, not the model) asks once, in the senior's address form: „Czy jest jeszcze coś, co sprawia Pani trudność albo co odkłada Pani na później? Na przykład naprawa w domu, zakupy albo sprawa w urzędzie." (Panu / Ci / neutral forms). A yes → the next need, the same way; „Nie, to wszystko" → the cards.
  - Safety cap: 10 answers, then the cards. „Wystarczy" ends any time. No question counter on screen.
  - **Check note** on the start screen and above the cards, read aloud in voice mode: „Asystent stara się dobrze zrozumieć, ale może się pomylić. Warto sprawdzić, czy wszystko się zgadza, zanim Pani opublikuje." (Pan / ty / neutral forms). Part of the safety story: the app says itself that it can be wrong, and nothing goes out without the senior's tap.
- Results screen: **„Ktoś z sąsiedztwa może Pani pomóc"** (Panu / Ci / neutral) + „Dzieli nas od tego jedno kliknięcie: wystarczy nacisnąć „Opublikuj"." AI proposes **2–3 ready announcements** as big cards (title in plain words, when, in person/phone), each with **„Opublikuj"** (one tap) and „Zmień". When and in person/phone come from what the senior said in the follow-ups, not from guesses. Nothing is published without the tap.
- **Custom announcement:** „Co ostatnio sprawia trudność?" („Jednym zdaniem: co jest trudne albo co czeka na później?") → AI fills the details → summary in plain language → „Opublikuj".
- The interview can also suggest **events** that match („W środę jest bingo w bibliotece, 400 m od Pani/Pana") and **event proposals** („Chciałaby Pani klub książki? Mogę to zaproponować bibliotece").
- **When the conversation touches something serious**: **the conversation ends immediately** — no more AI questions, no announcement suggestions.
  - **What counts as serious (threshold):** violence or abuse, thoughts of self-harm or a mental crisis, no food / unable to cope at home, a scam in progress, immediate danger. A **mere mention** („zdrowie mam słabe, ale potrzebuję tylko kogoś do zakupów") does **not** end the conversation; the AI just doesn't ask about it and carries on. Test the threshold on 10–15 example sentences before the demo.
  - The screen starts with **one fixed, human sentence written by us** (not by the AI), read aloud in voice mode: „Dziękuję, że Pani/Pan o tym powiedział(a). To ważne. Są ludzie, którzy pomogą w tym lepiej niż ja."
  - Then it shows only:
  1. **„Czy chcesz, żeby zadzwonił do Pani/Pana ktoś z fundacji, która pomaga w takich sprawach?"** — big „Tak" / „Nie, dziękuję". After „Tak" the senior gets an honest time: „Ktoś zadzwoni najpóźniej {jutro / w poniedziałek}. Jeśli to pilne, zadzwoń teraz:" followed by the numbers below. With „Tak", a contact request goes **only to a partner foundation that handles this topic** (set when the foundation was onboarded); the foundation learns first name, phone and the general topic, never the conversation. **Volunteers never see or handle these situations.**
  2. **„Nie chcesz czekać?"** — helpline numbers from a verified list in the app (**never generated by the AI**), incl. the local social-help centre (MOPS), each with a big „Zadzwoń" button.
  3. If there is immediate danger: a big „Zadzwoń 112" above everything else.
  4. **„To nie o to chodziło"** (small, at the bottom): goes to the normal category tiles (no AI), so a false alarm never blocks ordinary help.
  - **Evenings, nights and weekends** (outside the foundation's hours): 24/7 lines (112, 800 70 2222) are shown first and the foundation call-back says when they'll call.
  Crisis parts of the transcript are not stored.
- Announcement status in plain words: „Szukamy pomocnika" → „Kuba chętnie pomoże" → „Umówione na czwartek 10:00" → „Zrobione".
- ≤ 3 taps from home to a published custom announcement.

### 5.3 Volunteer: suggestions without spam
- **Suggestions, not alerts per announcement.** A volunteer receives at most what their frequency setting allows (default: max 1 per day, plus „pilne" ones if they opted in). Each suggestion is the best match, with a **personal reason**: distance („600 m od ciebie, to twój sąsiad"), their history („pomagałeś już z telefonem", „pomagałeś Pani Halinie w zeszłym tygodniu"), availability.
- **Event invitations** the same way: „W środę bingo w bibliotece — byłeś tam pomocnikiem w zeszłym tygodniu, przydasz się znowu."
- A volunteer can always open **„Ogłoszenia w okolicy"**: open announcements nearby, filters by category, distance, time.
- If an announcement has no response after a while, the next-best volunteers get it in their next suggestion (still within their limits).
- Volunteers never post their own offers.

### 5.4 Connect
- „Chętnie pomogę" with an AI-drafted, editable first message → senior accepts or declines with big buttons.
- In-app chat (polling 2–3 s). „Udostępnij numer telefonu" after both accept (many seniors prefer calling). Address only after acceptance.
- Optional date/time → reminder before → confirmation prompt after.
- Anyone can cancel at any time; the senior is notified kindly and the announcement goes back to „Szukamy pomocnika".

### 5.5 After the help
1. Both get a short question (🟡 wording to refine, e.g. „Spotkaliście się?" / „Czy pomoc się odbyła?") → *Tak* / *Coś poszło nie tak* (+ note). The volunteer picks the time spent (30 min / 1 h / 2 h / dłużej).
2. Both *Tak* → the senior can send **„Dziękuję"** (one tap, optional message or voice). One gentle reminder after 24 h, nothing more.
3. The help goes into the volunteer's **history**: date, category, time, thank-you. No points, no ranking. This history feeds future suggestions (§9) and, later, certificates.

### 5.6 Events
- Created by **organizations and their members** only.
- **Seniors propose events:** „Zaproponuj wydarzenie" (voice or text, or from the interview) → a proposal visible to organizations in the city → an organization can turn it into an event. Seniors can offer to lead one („Mogę nauczyć szycia") → tag „Seniorzy uczą".
- Event fields: title, description, public venue, date/time, capacity, accessibility info, free/paid, „Seniorzy uczą" tag, number of volunteer helpers needed.
- List („Ten tydzień / Później") and details in plain language; **„Zapisz się"** with one tap; cancel with one tap; waitlist when full; reminder the day before (read aloud in voice mode).
- **„Potrzebuję kogoś do towarzystwa / podwiezienia"** on sign-up → creates a normal announcement linked to the event.
- Volunteers sign up as helpers („Pomogę przy wydarzeniu"); this counts in their history.
- **„Podaj dalej"** on every event: share (Web Share API: SMS, WhatsApp, e-mail) or a big QR code.

### 5.7 Safety & problems
- Phone verification, one account per number.
- „Coś poszło nie tak" / „Zgłoś" on every announcement, chat and profile → support queue (human review).
- Block user.
- Meeting tips on the meeting screen („Spotkajcie się najpierw w miejscu publicznym", „Nie przekazuj pieniędzy ani kart"), read aloud in voice mode.
- **Future (pitch only, nothing in the app): identity verification for everyone** (seniors and volunteers) through **login.gov.pl (Węzeł Krajowy)**, which offers mObywatel, profil zaufany, e-dowód and bank login, so seniors without mObywatel can use their bank. As a city-run service the app fits Węzeł Krajowy, which is meant for public services. Fallback for people with none of these: verification in person at OPS, a library or a partner foundation. „Zweryfikowany" badge on every profile.
- „Gdzie szukać wsparcia" screen always reachable from „Pomoc" (§10).

## 6. Feature list

| Priority | Feature |
|---|---|
| **MVP (must demo)** | Phone-only sign-up + fake OTP · age range → presets · **senior AI interview with voice mode** (read aloud + speak) → 2–3 one-tap announcements · custom announcement (voice/text → AI summary) · volunteer setup with chips + suggestion frequency · **smart suggestions** (max per day, personal reasons) + „Ogłoszenia w okolicy" · „Chętnie pomogę" / accept / chat / share phone · confirm + „Dziękuję" + volunteer history · events: list, details, one-tap sign-up, companion request, „Podaj dalej", volunteer helper sign-up, **event invitations based on history** · senior event proposals (submit) · presets Prosty / Standard / Młody, themes, font size, keyboard · `/design-system` page · PostHog anonymous + preset flag · seed data · one-command local setup |
| **Stretch** (in order) | Organization panel (create events, review proposals; otherwise seeded) · printable history summary (clearly not a certificate) · event calendar view · support queue view · real-time chat |
| **Future slide** | mObywatel volunteer verification + badge · certificates via foundations (after legal consultation) · seniors without a smartphone (phone line, family/coordinator posting) · more cities |

## 11. Stack & architecture

| Layer | Choice ✅ | Why |
|---|---|---|
| App | Next.js (App Router) + TypeScript, mobile-first | One codebase for UI + API |
| UI | Tailwind + shadcn/ui (Radix) | Fast, accessible primitives |
| DB | PostgreSQL + pgvector in Docker (`pgvector/pgvector:pg17`) | Data and vectors in one place |
| ORM | Drizzle + drizzle-kit | Native `vector` columns |
| Auth | Better Auth, **phone number + OTP only** (phone-number plugin, fake OTP `000000` behind `PhoneVerifier`); the plugin only ever sees the phone HMAC (+ AES-GCM copy for sharing) | Simplest sign-up for seniors; no SMS cost in the demo |
| AI | `@anthropic-ai/sdk` (Sonnet 5.5 / Haiku 5.5); embeddings via `lib/ai/embed.ts`. **All model calls go through `lib/ai/provider.ts`**, so the provider can be swapped (see below) | MVP uses Claude because we had credits |
| AI in production (pitch) | Swap to a model hosted in the EU or run locally (e.g. an open Polish model such as Bielik or PLLuM, or another EU provider); local speech-to-text (e.g. Whisper) instead of the browser's cloud recognition. Same code path thanks to `lib/ai/provider.ts` | Seniors' conversations stay in the EU / on the city's servers |
| Voice | Web Speech API: `SpeechRecognition` (`pl-PL`) + `speechSynthesis`; typing fallback | No extra service; works in Chrome/Edge for the demo |
| Chat & notifications | Polling every 2–3 s | Reliable in a laptop demo |
| Encryption | Phone as HMAC; shared phone numbers AES-GCM encrypted at rest (`node:crypto`) | Privacy + technology criterion |
| Worker | `worker` service in docker compose (loop or pg-boss): suggestion batches, reminders, waitlist promotion | Automation |
| Analytics | **PostHog** (`posthog-js`), EU, anonymous: no `identify`, cookieless (`persistence: 'memory'`), **no session recording** (and no Microsoft Clarity), inputs masked. Flag `default-preset`. Events: `onboarding_completed`, `preset_changed`, `font_changed`, `voice_used`, `interview_completed`, `announcement_published {source}`, `time_to_first_announcement`, `event_signup`. App works without it | Ready to A/B-test the age-adaptive UI; claim "prepared for testing", not "we have data" |
| Geo | No map SDK; distance in SQL | Maps are a time sink |
| Run / demo | `docker compose up` + `pnpm db:migrate && pnpm db:seed`; two browser profiles side by side (Chrome for speech); no hosting | |

```text
[Browser] ── lib/api/<area>.ts (typed clients) ──▶ app/api/** route handlers ──▶ lib/<area>/service.ts ──▶ Drizzle ──▶ [Postgres + pgvector]
                                                                                    ▲
                                                         [worker] ── lib/<area>/jobs.ts ┘
```

The full list of routes, their owners and exact request/response shapes is in **§21 (Contracts)**. Conventions in **§20**.

Folder ownership (details in §20):

```text
db/, lib/types.ts, lib/contracts/, lib/env.ts, lib/auth/, lib/crypto/, lib/http/, lib/account/, lib/notifications/, lib/safety/, lib/preferences/, lib/api/client.ts, lib/api/account.ts, worker/ (runner + job registry), docker-compose.yml, package.json, app shell (app/layout.tsx, app/providers.tsx, app/globals.css base, temporary app/(shell)/), README, STATUS.md template → Foundation
lib/ai/, lib/voice/, lib/api/ai.ts, app/api/interview/, app/api/announcements/parse/, app/api/connections/[id]/draft-intro/, screens app/(main)/rozmowa/ (interview, cards, support screen) + app/(main)/ogloszenia/nowe/, components/interview/   → AI & voice
lib/matching/, lib/api/matching.ts, app/api/announcements/ (except parse), app/api/suggestions/, app/api/connections/ (except confirm, thanks, draft-intro), app/api/messages/, screens app/(main)/ogloszenia/ (except nowe/) + app/(main)/rozmowy/, components/matching/   → Matching
lib/events/, lib/history/, lib/support/, lib/api/events.ts, app/api/events/, app/api/event-proposals/, app/api/history/, app/api/support/, app/api/connections/[id]/{confirm,thanks}/, screens app/(main)/wydarzenia/ + app/(main)/potwierdz/, components/events/   → Events & history
app/(main)/ layout + home + start/ + profil/ (except profil/pomagam/), app/design-system/, components/ (root, ui/, display/), styles/, lib/copy/ (except the sections below), lib/brand.ts, lib/analytics/   → UI
db/seed-data/, docs/, pitch/, screens app/(main)/profil/pomagam/ + app/(main)/historia/, components/history/   → Pitch & data

Screens (decision #29): every agent builds the screens for its own API. `lib/copy/pl.ts` sections: `interview`, `announcement`, `support`, `voice` → AI; `suggestion`, `connection`, `chat` → Matching; `events`, `afterHelp` → Events; `history` → Pitch; the rest → UI. Add keys only inside your own section. Shared component, layout or nav change → Request to UI in `STATUS.md`.
```

## 12. Design system, age-adaptive UI & accessibility

**Brand voice:** warm, plain Polish, short sentences, neutral forms that work for every age („Powiedz, co ostatnio jest trudne"). Button labels follow the loop: **„Porozmawiajmy" / „Opublikuj" → „Chętnie pomogę" → „Dziękuję" → „Podaj dalej"** (share an event / invite a friend). The senior interview uses polite, very short sentences because they are read aloud.

### 12.1 Architecture: three independent switches on `<html>`

```html
<html lang="pl" data-preset="mlody|standard|prosty" data-theme="light|dark|contrast" data-font="1|2|3">
```

- `data-preset`: the **age-adaptive look** (§12.2). Default from the age range (and PostHog flag `default-preset`), always changeable in settings.
- `data-theme`: light / dark / high contrast; default from `prefers-color-scheme` / `prefers-contrast`.
- `data-font`: A / A+ / A++ = ×1 / ×1.25 / ×1.5 on top of the preset's base size.
- All three are CSS-variable overrides. Components branch on preset only for the home screen layout (`usePreset()`).
- Stored on the profile and in a cookie so the first paint is already correct.

### 12.2 Presets (age-adaptive look) — the main innovation

| | **Młody** (18–34 default) | **Standard** (35–64 default) | **Prosty** (65+ offered) |
|---|---|---|---|
| Base font | 16 px | 17 px | 20 px |
| Line height | 1.5 | 1.55 | 1.6 |
| Radius | 20 px (pill buttons) | 12 px | 16 px |
| Min tap target | 44 px | 44 px | 56 px |
| Spacing | compact | medium | generous |
| Navigation | bottom nav, 5 items | bottom nav, 5 items | no nav bar: home with big tiles, „Wróć" button on every screen |
| Icons | icon + label where space allows | icon + label | always icon **with** a text label |
| Motion | small transitions (off with reduced motion) | minimal | none |
| Home screen | suggestions + „Ogłoszenia w okolicy" + events | suggestions + „Ogłoszenia w okolicy" + events | 3 big tiles: „Porozmawiajmy / Potrzebuję pomocy", „Wydarzenia", „Moje sprawy"; voice mode on by default |
| Contrast target | AA (4.5:1) | AA | **AAA (7:1)** |

Prosty rules: one main action per screen; no swipe-only gestures; no auto-dismissing toasts; plain-language confirmations with undo; „Mów" button next to every text box; „Przeczytaj na głos" on every screen with important text.

### 12.3 Tokens (contrast checked with the WCAG formula)

**Light (Młody / Standard)**

| Token | Value | Contrast |
|---|---|---|
| `--bg` | `#FFFBF5` | – |
| `--surface` | `#FFFFFF` | – |
| `--text` | `#1C1917` | 17.0 on bg |
| `--text-muted` | `#57534E` | 7.4 on bg |
| `--primary` (teal) | `#0F766E`, text on it `#FFFFFF` | 5.3 / 5.5 |
| `--accent` („Dziękuję", events) | `#C2410C`, text on it `#FFFFFF` | 5.0 / 5.2 |
| `--border-input` | `#78716C` | 4.8 on white |
| `--border-card` | `#E7E5E4` (decorative only) | – |
| `--focus` | `#1D4ED8`, 3 px outline + 2 px offset | 6.5 |
| `--danger` / `--success` | `#B91C1C` / `#166534` | 6.3 / 6.9 |

**Dark:** bg `#1C1917`, surface `#292524`, text `#FAFAF9` (16.7), muted `#D6D3D1` (11.7), primary `#5EEAD4` with text `#042F2E` (11.8 / 9.8), accent `#FDBA74` (10.4), input border `#A8A29E` (6.0), focus `#93C5FD` (9.7).

**High contrast:** bg `#FFFFFF`, text `#000000` (21), primary `#00443C` (11.1), accent `#8A2C00` (8.6), focus `#0000C8` 4 px (11.5), all borders `#000000`, no shadows, no tinted backgrounds.

**Prosty (light):** bg `#FFFFFF`, text `#1C1917` (17.5), primary `#115E59` (7.6, AAA), no muted text.

**Category colours** (text/icon on tint chip, all ≥ 4.5:1; reuse for help categories and events):

| Fg | Tint | Fg | Tint |
|---|---|---|---|
| `#6D28D9` | `#EDE9FE` | `#4338CA` | `#E0E7FF` |
| `#0369A1` | `#E0F2FE` | `#334155` | `#E2E8F0` |
| `#1D4ED8` | `#DBEAFE` | `#166534` | `#DCFCE7` |
| `#92400E` | `#FEF3C7` | `#BE123C` | `#FFE4E6` |
| `#9A3412` | `#FFEDD5` | `#155E75` | `#CFFAFE` |
| `#A21CAF` | `#FAE8FF` | `#44403C` | `#F5F5F4` |

Category is never shown by colour alone: chip = icon + name.

**Typography:** **Atkinson Hyperlegible Next** (`@fontsource/atkinson-hyperlegible-next`; designed for low-vision readers, OFL, latin-ext subset has Polish characters). Scale (rem × preset × font switch): 0.875 / 1 / 1.25 / 1.5 / 2. Weights 400 and 700.

**Other:** Lucide icons only (24 px, 28 px in Prosty). Spacing 4 / 8 / 12 / 16 / 24 / 32. Slides use the same tokens and font.

**`/design-system` page:** every token and component in every state under all presets and themes (switches at the top). Shown to the jury for ~15 s.

### 12.4 Senior entry points

- „Aa / Większe litery" on the very first screen, before sign-up.
- Age range in onboarding → 65+ → offer Prosty with a side-by-side preview. Store only the range, never the exact age.
- **Voice mode** (default in Prosty, toggle in settings): questions and important texts read aloud (`speechSynthesis`), answers by speaking (`SpeechRecognition`), big „Mów" / „Powtórz" / „Wycisz" buttons, transcript always visible and editable.

### 12.5 Accessibility: WCAG 2.2 level AA

AA is what Polish public bodies must meet (WCAG 2.1 AA, 2019 digital accessibility act), and our customer is a city, so it's also a sales requirement. AAA contrast in Prosty and high contrast.

| WCAG criterion | What we do |
|---|---|
| 1.1.1 Text alternatives | `alt` on images, `aria-label` on icon-only buttons |
| 1.3.1 Structure | Headings in order, landmarks, lists, `<label>` on every field |
| 1.4.1 Colour not the only signal | Icons + text for categories, errors, statuses |
| 1.4.3 / 1.4.11 Contrast | Tokens above |
| 1.4.4 / 1.4.10 Resize and reflow | Works at A++ plus 200 % zoom and 320 px width |
| 1.4.12 Text spacing | No fixed heights on text containers |
| 2.1.1 Keyboard | Everything usable by keyboard |
| 2.2.1 Timing | No auto-dismissing messages with actions; OTP not time-pressured |
| 2.3.3 Motion | `prefers-reduced-motion` respected; none in Prosty |
| 2.4.1 Skip link | „Przejdź do treści" first |
| 2.4.3 / 2.4.7 Focus | Logical order, visible focus ring |
| 2.4.11 Focus not obscured | `scroll-padding-bottom` = bottom nav height |
| 2.5.7 Dragging | No drag-only interactions |
| 2.5.8 Target size | ≥ 44 px (56 px in Prosty) |
| 3.1.1 Language | `lang="pl"` |
| 3.2.6 Consistent help | „Pomoc / Zgłoś problem" in the same place on every screen |
| 3.3.1 / 3.3.3 Errors | Text error next to the field + how to fix it |
| 3.3.7 Redundant entry | Never ask the same thing twice |
| 3.3.8 Accessible authentication | OTP allows paste, `autocomplete="one-time-code"`, no CAPTCHA |
| 4.1.2 Name, role, value | Native elements first |
| 4.1.3 Status messages | `aria-live="polite"` for new messages, notifications, „Wysłano"; AI announces the finished answer only |

**Testing:** `eslint-plugin-jsx-a11y`; `@axe-core/playwright` on main screens × 3 themes + Prosty; keyboard-only run of the core loop; quick VoiceOver/NVDA pass on the interview and announcement screens.

### 12.6 UX checks

Custom announcement ≤ 3 taps; interview card → published in 1 tap; „Chętnie pomogę" ≤ 2 taps from a suggestion; event sign-up 1 tap; every screen has empty, loading and error states; hallway test with 2–3 people from other teams (ideally someone pretending to be a senior with A++ and Prosty).

---

# Your milestone tasks

## M0 — Plan locked (v3)
- [x] `[ALL]` Seniors only, phone sign-up, AI interview for seniors, suggestions without spam, events + proposals (PROJECT.md §18)
- [x] `[ALL]` Re-run `python3 tools/split_agents.py`; delete any old `agents/points.md`
- [x] `[ALL]` Assign people/agents to workstreams (§19); start agents in the order of §22 with the prompts in `agents/PROMPTS.md`

## M1 — Skeleton & contracts (→ +2 h)
- [x] `[UI]` **Design system first** (§12): `data-preset` / `data-theme` / `data-font`, tokens, Atkinson Hyperlegible Next, Lucide; settings in profile + cookie
- [x] `[UI]` `/design-system` page (grows with components); `lib/copy/pl.ts` incl. texts for every `NotificationKind`
- [x] `[UI]` PostHog: EU, cookieless, no identify, **session recording off**, flag `default-preset`

**Done when:** fresh clone → 3 commands → sign in with a phone number and `000000` → shell that switches preset, theme and font size.

## M2 — Onboarding (→ +4 h)
- [x] `[UI]` First screen: „Aa / Większe litery", „Potrzebuję pomocy" / „Chcę pomagać"; phone + code; age range → preset offer with side-by-side preview; first name + district

**Done when:** a senior (Prosty) and a volunteer (Młody) each reach their home screen.

## M4 — Suggestions & connect (→ +12 h) — checkpoint C3 at the end
- [x] `[UI]` Volunteer home `/` with Matching's suggestions widget + „Ogłoszenia w okolicy" link
- [ ] `[ALL]` **Hallway test** with 2–3 people from other teams (one plays a senior in Prosty + voice + A++)

**Done when:** Kuba gets one suggestion with a personal reason and reaches a chat with Halina.

## M6 — Events & proposals (→ +17 h) — checkpoint C4, **MVP feature freeze after this**
- [x] `[UI]` Prosty home `/` (with Events' teaser widget from `components/events/`): 3 tiles „Porozmawiajmy / Potrzebuję pomocy", „Wydarzenia", „Moje sprawy"

**Done when:** the full core loop (§0) runs end-to-end from a fresh clone.

## M8 — Polish & hardening (→ +22 h)
- [x] `[UI]` Plain-language copy pass (incl. the after-help question wording); loading/empty/error states everywhere
- [x] `[UI]` Accessibility pass (§12.5): axe on main screens × 3 themes + Prosty, keyboard-only core loop, screen-reader check, A++ + 200 % zoom at 320 px
- [ ] `[UI]` Fix everything from the hallway test
- [ ] `[ALL]` Bug bash, blockers only

**Done when:** the demo runs 3× in a row without a glitch.

## M9 — Pitch (→ end)
- [ ] `[ALL]` Rehearse the 7-min script twice (two Chrome profiles logged in, headset mic, demo DB reset)

---

# Shared reference

## 20. Conventions (every agent follows these)

**Repo layout** (one Next.js app, no monorepo):

```text
app/                    Next.js routes. app/api/<area>/... = route handlers (the only backend entry points)
app/(main)/             screens, split by area (§11, decision #29): UI = layout, home, start/, profil/; AI = rozmowa/, ogloszenia/nowe/; MATCH = ogloszenia/, rozmowy/; EVT = wydarzenia/, potwierdz/; PITCH = profil/pomagam/, historia/
app/design-system/      design system page (UI agent)
components/             shared React components (UI agent); components/ui = shadcn; components/<interview|matching|events|history>/ = that area's agent
db/schema.ts            Drizzle schema (Foundation only)
db/migrations/          generated by drizzle-kit (Foundation only)
db/seed/                seed runner (Foundation) + db/seed-data/*.json (Pitch & data)
lib/types.ts            shared domain types (Foundation only, frozen after M1)
lib/contracts/          zod schemas for every API request/response (Foundation creates in M1 from §21)
lib/api/<area>.ts       typed client functions the UI calls (owned by the area's backend agent)
lib/<area>/             server logic per area: queries.ts, service.ts, jobs.ts (owned by the area agent)
lib/copy/pl.ts          all UI texts in Polish; each agent edits only its own sections (§11); backend never sends display text except AI output
lib/auth/, lib/crypto/  Foundation (sessions, requireUser, HMAC, AES-GCM)
lib/http/               Foundation: handle(), ok() / fail(), parseBody/parseQuery/parseId, ApiError helpers
lib/api/client.ts       Foundation: apiGet / apiSend, used by every lib/api/<area>.ts
lib/account/, lib/notifications/, lib/safety/   Foundation: profile, categories, notify(), reports, blocks
lib/preferences/        Foundation: <html data-*> switches, PreferencesProvider, usePreset()
lib/ai/, lib/voice/     AI & voice agent
lib/analytics/          UI agent (PostHog)
worker/                 runner + job registry (Foundation); job bodies live in lib/<area>/jobs.ts
STATUS.md               shared progress log (§22)
```

**Backend rules**
- Every endpoint is a route handler in `app/api/...`. No server actions (one style = fewer integration bugs).
- Validate every input and output with the zod schema from `lib/contracts/`. Response shape always `{ data: T }` or `{ error: { code: string, message: string } }` with a proper HTTP status.
- Auth: `const user = await requireUser(req)` from `lib/auth/` (401 if missing). Org-only routes: `requireOrgMember(user, orgId)`.
- DB access only through Drizzle, in `lib/<area>/queries.ts`. Never import another area's `queries.ts`; call its `service.ts` exports instead.
- IDs are UUID strings; timestamps are ISO strings in the API (Date objects only inside the server).
- Notifications are stored as `{ kind, params }`; the UI turns them into Polish text via `lib/copy/pl.ts`. Notification kinds are listed in §21.
- AI calls only through `lib/ai/provider.ts`; embeddings only through `lib/ai/embed.ts`.
- Env vars only through `lib/env.ts` (Foundation; zod-validated).

**Frontend rules**
- Data fetching only through `lib/api/<area>.ts` functions (SWR for reads, plain calls for mutations). Never `fetch('/api/...')` directly in a component.
- Colours, sizes and radii only via the tokens in §12; never hard-coded.
- Every screen: loading, empty and error state; works with keyboard; works in all 3 presets, 3 themes, 3 font sizes.
- All texts in `lib/copy/pl.ts`, plain Polish; address the senior with `profile.addressForm` where it fits.

**Stubs first (so nobody waits)**
- Each backend agent's **first commit** creates all its routes returning fixture data that matches the contract (from `db/seed-data/` or `lib/<area>/fixtures.ts`), plus its `lib/api/<area>.ts` client. Real logic replaces the fixtures later without changing the contract. The UI agent builds against these from the start.

**Quality gates (Definition of Done for any task)**
- `pnpm typecheck`, `pnpm lint` pass; the app starts from a fresh clone (§11).
- New route has a zod contract and is listed in §21.
- Agent wrote a line in `STATUS.md`.

**Git**
- Branch per agent: `fnd/*`, `ai/*`, `match/*`, `evt/*`, `ui/*`, `pitch/*`; ideally one `git worktree` per agent.
- Small commits, rebase on `main` often, merge to `main` only when the build is green. Conventional prefixes: `feat(area):`, `fix(area):`, `chore:`.
- Never commit `.env`.

## 21. Contracts (shared types and API)

Foundation writes these **exactly** into `lib/types.ts` and `lib/contracts/*.ts` (zod) in M1. After that they are frozen; changes only via §22.

```ts
// ---- enums ----
type Preset = 'mlody' | 'standard' | 'prosty';
type Theme = 'light' | 'dark' | 'contrast';
type FontScale = 1 | 2 | 3;
type AgeRange = '18-34' | '35-64' | '65+';
type HelpMode = 'in_person' | 'phone';
type Urgency = 'normal' | 'soon' | 'urgent';
type AnnouncementStatus = 'open' | 'matched' | 'done' | 'cancelled';
type ConnectionStatus = 'offered' | 'accepted' | 'declined' | 'done' | 'problem' | 'cancelled';
type SupportTopic = 'zdrowie' | 'kryzys' | 'samotnosc' | 'przemoc' | 'socjalne' | 'oszustwo' | 'demencja';
type SuggestFrequency = 'daily' | 'few_weekly' | 'urgent_only';
type NotificationKind =
  | 'suggestion_new' | 'connection_offered' | 'connection_accepted' | 'connection_declined'
  | 'connection_cancelled' | 'message_new' | 'meeting_reminder' | 'confirm_prompt'
  | 'thanks_received' | 'thanks_reminder' | 'event_reminder' | 'event_waitlist_promoted'
  | 'event_invitation' | 'support_contact_reminder';

// ---- entities (API shape, camelCase) ----
interface Profile { id: string; firstName: string; district: string; city: string;
  isSenior: boolean; canHelp: boolean; ageRange: AgeRange | null; preset: Preset; theme: Theme;
  fontScale: FontScale; voiceMode: boolean; addressForm: string | null; onboardingDone: boolean; }
interface VolunteerSettings { categoryIds: number[]; availability: { morning: boolean; afternoon: boolean;
  evening: boolean; weekend: boolean }; maxDistanceKm: number; suggestFrequency: SuggestFrequency;
  acceptsUrgent: boolean; acceptsPhoneHelp: boolean; }
interface HelpCategory { id: number; slug: string; namePl: string; icon: string; }
interface Announcement { id: string; seniorId: string; seniorFirstName: string; addressForm: string | null;
  categoryId: number; title: string; description: string; whenText: string; startsAt: string | null;
  district: string; distanceKm: number | null; mode: HelpMode[]; urgency: Urgency;
  source: 'interview' | 'custom' | 'event_companion'; eventId: string | null;
  status: AnnouncementStatus; createdAt: string; }
interface Suggestion { id: string; kind: 'announcement' | 'event'; announcement?: Announcement;
  event?: EventItem; reasonText: string; reasons: string[]; sentAt: string; }
interface Connection { id: string; announcementId: string; helperId: string; seniorId: string;
  helperFirstName: string; seniorFirstName: string; seniorAddressForm: string | null; status: ConnectionStatus;
  scheduledFor: string | null; phone: string | null; /* the other person's, only after they shared it */
  myPhoneShared: boolean; intro: string | null;
  myConfirmation: 'ok' | 'problem' | null; otherConfirmation: 'ok' | 'problem' | null;
  thanks: { message: string; createdAt: string } | null; createdAt: string; }
interface Message { id: string; connectionId: string; senderId: string; body: string; createdAt: string; }
interface EventItem { id: string; orgId: string; orgName: string; title: string; description: string;
  placeName: string; address: string; startsAt: string; endsAt: string; capacity: number | null;
  spotsLeft: number | null; category: string; accessibility: { wheelchair?: boolean; toilet?: boolean;
  quietRoom?: boolean; notes?: string }; isFree: boolean; seniorsTeach: boolean;
  volunteersNeeded: number; mySignup: { role: 'participant' | 'helper'; status: 'going' | 'waitlist';
  needsCompanion: boolean } | null; }
interface EventProposal { id: string; text: string; category: string | null; canLead: boolean;
  status: 'new' | 'accepted' | 'declined'; createdAt: string; }
interface HistoryEntry { kind: 'help' | 'event_helper'; date: string; categoryId: number | null;
  title: string; durationMinutes: number | null; thanks: string | null; }
interface History { totals: { helps: number; minutes: number; eventsHelped: number }; entries: HistoryEntry[]; }
interface SupportResource { id: string; topic: SupportTopic | 'all'; name: string; phone: string;
  hoursText: string; is247: boolean; }
interface Notification { id: string; kind: NotificationKind; params: Record<string, string | number>;
  readAt: string | null; createdAt: string; }

// ---- organization panel & support queue (M7, decision #32) ----
interface OrgMembership { orgId: string; orgName: string; kind: OrgKind; role: 'admin' | 'member';
  supportTopics: SupportTopic[]; }
interface OrgEventInput { title: string; description: string; placeName: string; address: string;
  startsAt: string; endsAt: string; capacity: number | null; category: string;
  accessibility: EventItem['accessibility']; isFree: boolean; seniorsTeach: boolean;
  volunteersNeeded: number; fromProposalId?: string; }   // startsAt < endsAt checked in the route
interface OrgEvent extends EventItem { goingCount: number; waitlistCount: number; helpersGoing: number;
  fromProposalId: string | null; }
interface OrgProposal { id: string; text: string; category: string | null; canLead: boolean;
  status: 'new' | 'accepted' | 'declined'; createdAt: string; seniorFirstName: string; district: string;
  orgName: string | null; eventId: string | null; }
interface OrgSupportContact { id: string; topic: SupportTopic; firstName: string;
  phone: string | null; /* decrypted phone_enc; never a transcript */ consentAt: string; dueAt: string;
  status: 'new' | 'contacted' | 'closed'; remindedAt: string | null; escalatedAt: string | null; }
interface ReportItem { id: string; createdAt: string; reason: string; reporterFirstName: string;
  targetFirstName: string; targetId: string; connectionId: string | null; eventId: string | null;
  eventTitle: string | null; reviewedAt: string | null; }

// ---- AI ----
interface InterviewTurn { role: 'assistant' | 'user'; text: string; }
interface SuggestedAnnouncement { categorySlug: string; title: string; description: string;
  whenText: string; mode: HelpMode[]; urgency: Urgency; evidence: string; }
type InterviewResult =
  | { status: 'continue'; question: string }
  | { status: 'done'; addressForm: string | null; announcements: SuggestedAnnouncement[];
      eventMatches: string[]; eventProposal: { text: string; category: string | null; canLead: boolean } | null }
  | { status: 'support'; topic: SupportTopic; immediateDanger: boolean };   // session is closed
interface SupportSignal { topic: SupportTopic; immediateDanger: boolean; }
type AnnouncementParseResult =
  | { draft: SuggestedAnnouncement; followUp: string | null }
  | { draft: null; followUp: null; support: SupportSignal };   // serious topic → support screen
```

**API routes** (all JSON; `→` = response `data`):

| Method & path | Owner | Input | → Output |
|---|---|---|---|
| `POST /api/auth/phone/send` | FND | `{ phone }` | `{ ok: true }` |
| `POST /api/auth/phone/verify` | FND | `{ phone, code }` | `{ profile: Profile }` (sets session cookie) |
| `POST /api/auth/logout` | FND | – | `{ ok: true }` (clears session cookie) |
| `GET /api/me` · `PATCH /api/me` | FND | `Partial<Profile>` | `Profile` |
| `GET/PUT /api/me/volunteer-settings` | FND | `VolunteerSettings` | `VolunteerSettings` |
| `GET /api/categories` | FND | – | `HelpCategory[]` |
| `POST /api/interview` | AI | `{ sessionId?: string, answer?: string }` | `{ sessionId: string, result: InterviewResult }` (streaming optional) |
| `POST /api/announcements/parse` | AI | `{ text: string }` | `AnnouncementParseResult`: `{ draft: SuggestedAnnouncement, followUp: string \| null }` (unchanged) or, for a serious topic (§5.2), `{ draft: null, followUp: null, support: SupportSignal }` → support screen |
| `POST /api/announcements` | MATCH | `SuggestedAnnouncement & { source, eventId?, startsAt? }` | `Announcement` |
| `GET /api/announcements/mine` | MATCH | – | `Announcement[]` |
| `GET /api/announcements/nearby` | MATCH | `?categoryId&maxKm` | `Announcement[]` |
| `POST /api/announcements/:id/cancel` | MATCH | – | `Announcement` |
| `GET /api/suggestions` · `POST /api/suggestions/:id/dismiss` | MATCH | – | `Suggestion[]` / `{ ok }` |
| `POST /api/connections` | MATCH | `{ announcementId, intro }` | `Connection` |
| `GET /api/connections` · `GET /api/connections/:id` | MATCH | – | `Connection[]` / `Connection` |
| `POST /api/connections/:id/{accept,decline,cancel,share-phone}` | MATCH | `{ scheduledFor? }` | `Connection` |
| `POST /api/connections/:id/draft-intro` | AI | – (`:id` = an open announcement id, before the connection exists, or the volunteer's connection id) | `{ intro: string }` |
| `GET /api/messages?connectionId&after` · `POST /api/messages` | MATCH | `{ connectionId, body }` | `Message[]` / `Message` |
| `POST /api/connections/:id/confirm` | EVT | `{ outcome, note?, durationMinutes? }` | `Connection` |
| `POST /api/connections/:id/thanks` | EVT | `{ message? }` | `Connection` |
| `GET /api/history/:userId` | EVT | – | `History` |
| `GET /api/events` · `GET /api/events/:id` | EVT | `?from&to` | `EventItem[]` / `EventItem` |
| `POST /api/events/:id/signup` · `POST /api/events/:id/cancel` | EVT | `{ role, needsCompanion }` | `EventItem` |
| `POST /api/event-proposals` · `GET /api/event-proposals/mine` | EVT | `{ text, category?, canLead }` | `EventProposal` / `EventProposal[]` |
| `GET /api/support/resources` | EVT | `?topic` | `SupportResource[]` (24/7 first outside working hours) |
| `GET /api/support/callback` | EVT | `?topic` | `{ available: boolean }` — a partner foundation handles this topic; no side effects (no contact row). Asked before the call-back question on the support screen |
| `POST /api/support/contacts` | EVT | `{ topic }` | `{ expectedBy: string, orgName: string } \| { noOrg: true }` |
| `GET /api/notifications?after` · `POST /api/notifications/read` | FND | `{ ids }` | `Notification[]` / `{ ok }` |
| `GET /api/org/mine` | EVT | – | `OrgMembership[]` |
| `GET /api/org/:orgId/events` · `POST /api/org/:orgId/events` | EVT | `OrgEventInput` (with `fromProposalId`: proposal → `accepted`, `org_id`, `event_id`) | `OrgEvent[]` (from 30 days ago, soonest first) / `OrgEvent` |
| `PATCH /api/org/:orgId/events/:id` | EVT | `Partial<OrgEventInput>` without `fromProposalId` | `OrgEvent` |
| `GET /api/org/:orgId/proposals` · `POST /api/org/:orgId/proposals/:id/decline` | EVT | – | `OrgProposal[]` (status `new` in the org's city + those this org handled) / `OrgProposal` |
| `GET /api/org/:orgId/support-contacts` · `POST /api/org/:orgId/support-contacts/:id/status` | EVT | `{ status: 'contacted' \| 'closed' }` | `OrgSupportContact[]` / `OrgSupportContact` |
| `GET /api/org/:orgId/reports` · `POST /api/org/:orgId/reports/:id/reviewed` | EVT | – | `ReportItem[]` (city org members: all reports; other orgs: reports about their events) / `ReportItem` |
| `POST /api/reports` · `POST /api/blocks` | FND | `{ targetId, reason, connectionId?, eventId? }` | `{ ok }` |

Worker jobs (registered by Foundation in `worker/jobs.ts`, bodies in `lib/<area>/jobs.ts`): `buildSuggestions` (MATCH, every 15 min), `meetingReminders`, `confirmPrompts`, `thanksReminders`, `eventReminders`, `waitlistPromotion`, `supportContactEscalation` (EVT, every 5–15 min).

## 22. Multi-agent workflow (how the pieces become one app)

**Before every session, an agent reads:** `CLAUDE.md` → its `agents/<name>.md` → `STATUS.md` → `git log --oneline -20 main`. It never relies on memory of earlier sessions.

**`STATUS.md`** (repo root, shared log). Each agent has a section; at the end of every task it adds one dated line under: *Done* (what now exists on `main`, which routes are real vs stub), *Next*, *Blocked by*, *Requests* (contract or schema changes needed, addressed to Foundation), *Notes for others*. Short lines, newest at the top of each list. This file is how agents hand context to each other.

**Contract changes** (the only way to change §21 or the schema after M1):
1. Agent writes the request in `STATUS.md` → *Requests* (what, why, who is affected).
2. Foundation updates `PROJECT.md` §21/§7, `lib/types.ts`, `lib/contracts/`, migration; logs it in §18; re-runs `python3 tools/split_agents.py`; posts in `STATUS.md` → *Notes for others*.
3. Affected agents rebase and adapt. Additive changes (new optional field, new route) are preferred over breaking ones.

**Launch order**

```text
t0   Foundation (M1)          ── UI (design system, mocks) ── Pitch & data (categories, seed-data)
       │ types + contracts + stubs frozen  ← CHECKPOINT C1
t1   AI & voice   Matching   Events & history   (+ UI continues on real stubs)
       │ senior publishes an announcement ← C2 (end M3)
       │ volunteer reaches chat             ← C3 (end M4)
       │ full core loop                     ← C4 (end M6, feature freeze)
t2   polish, a11y, demo (all)
```

**Checkpoints** (Foundation or a human integrator runs them on `main`): fresh clone → 3 commands → walk the step of the core loop listed above in two browser profiles → fix integration bugs before anyone starts the next milestone. Results go into `STATUS.md`.

**Conflict avoidance**
- Ownership in §11 is strict; shared files (`lib/types.ts`, `db/schema.ts`, `worker/jobs.ts`, `lib/env.ts`, `package.json` dependencies) are changed only by Foundation on request.
- New npm dependency? Ask Foundation in *Requests* (one lockfile).
- UI never invents fields; if the contract lacks something, it's a request, not a workaround.

**Kickoff prompts:** `agents/PROMPTS.md` has a ready prompt per agent.

## 15. Judging criteria → where we score

| Criterion | Pts | How we score |
|---|---|---|
| Fit with the theme | 10 | Volunteers' time not wasted; seniors pass knowledge on at events („Seniorzy uczą"); „Podaj dalej" sharing |
| Main function (connecting people fast) | 10 | Interview → one-tap announcement → targeted suggestion → „Chętnie pomogę"; event companion requests |
| Technology | 10 | Voice mode (speech in/out), AI interview with structured output, pgvector history-based matching, suggestion batching worker, encryption (HMAC, AES-GCM), PostHog feature flags |
| UI design system | 10 | §12 tokens + 3 presets + `/design-system` page + consistent slides |
| UX | 15 | Conversation instead of forms, ≤ 3 taps for a custom announcement, plain language, all states designed, hallway test |
| Accessibility | 5 | Prosty preset, voice mode, themes incl. high contrast, font size, keyboard, WCAG 2.2 AA |
| Innovation | 15 | Age-adaptive UI ready for A/B tests, AI that discovers needs, quiet personalised suggestions, help + events + proposals in one city platform |
| Growth & sales potential | 15 | §3: city as customer, foundations as partners, mObywatel/certificates/other cities next |
| Presentation | 10 | §14 script, fixed speaker roles, 2 rehearsals |

**Hard gate:** the app must work live in front of the jury.

## 16. Cut list (if we fall behind)

| # | Cut | Fallback |
|---|---|---|
| 1 | Organization panel | Events and proposals seeded |
| 2 | Event calendar view | List „Ten tydzień / Później" |
| 3 | Printable history | History list on the profile |
| 4 | Dark theme | Light + high contrast + font size stay |
| 5 | Interview suggests events/proposals | Separate „Zaproponuj wydarzenie" button only |
| 6 | Embeddings / history_score | Category + distance + availability only |
| 7 | Worker batches | Suggestions computed when a volunteer opens the app (limits still apply) |
| 8 | Waitlist | Sign-up closes when full |
| 9 | Młody preset | Młody users get Standard (keep Prosty vs Standard!) |
| 10 | Speech synthesis (reading aloud) | Speech input only |

**Never cut:** phone sign-up · AI interview with voice input → one-tap announcements · custom announcement · suggestions with limits and reasons · „Chętnie pomogę" / accept / chat · confirm + „Dziękuję" + history · events list + one-tap sign-up + companion request + „Podaj dalej" · Prosty vs Standard + font size + high contrast + keyboard · `/design-system` page · PostHog flag · seed + reset-demo script.

## 18. Decisions log

| # | Decision |
|---|---|
| 1 | Stack: Next.js + Postgres/pgvector in Docker + Drizzle + Better Auth + Anthropic SDK; no hosting, laptop demo |
| 2 | **Seniors only** (v3). Other groups dropped from scope |
| 3 | **No points system**, no gamification; „Dziękuję" is a message only |
| 4 | City/OPS funds upkeep; foundations partner to bring volunteers and seniors; the app is the middleman, no coordinator in the MVP loop |
| 5 | Certificates via foundations: future, after legal consultation; MVP keeps a confirmed history |
| 6 | **Sign-up with phone number + OTP only** (fake code in demo) |
| 7 | **Identity verification for everyone** (seniors and volunteers) via login.gov.pl (mObywatel, profil zaufany, e-dowód, bank): **pitch only**, no mock in the app; in-person fallback at OPS/foundation |
| 8 | **AI interview moved to seniors**: voice mode, discovers needs, proposes 2–3 one-tap announcements; plus custom announcements. Volunteer onboarding is a simple form (no AI) |
| 9 | Volunteers only respond, never post offers; seniors may also help |
| 10 | Suggestions instead of notification floods: frequency setting, personal reasons from distance and history, event invitations based on past helping |
| 11 | Events: created by organizations and their members; seniors propose events (and can offer to lead them); one-tap sign-up, companion request, „Podaj dalej" |
| 12 | Main innovation: age-adaptive UI (Młody / Standard / Prosty) + PostHog flags, presented as "ready for testing" |
| 13 | No session recording (no Microsoft Clarity, PostHog recording off) |
| 14 | Seniors without a smartphone: accepted limitation |
| 15 | Models: Sonnet 5.5 (interview), Haiku 5.5 (parsing, short texts); embeddings behind `lib/ai/embed.ts` |
| 16 | Rules (BIT Festival 2026): 24 h of coding; all code written during the event; repo public before presentations (private until then, secrets check); 7-min presentation; category „Klasyczna" |
| 17 | Encryption (HMAC phone, AES-GCM shared phone) + worker for the technology criterion |
| 18 | AI asks first how to address the senior; `address_form` used everywhere and shown to volunteers |
| 19 | Serious topics: the AI conversation ends immediately; fixed screen: „Czy chcesz, żeby zadzwonił do Pani/Pana ktoś z fundacji…?" → only to a foundation competent for that topic (never volunteers) + „Nie chcesz czekać?" list of verified helplines incl. MOPS + 112 for immediate danger |
| 20 | Organizations (foundations, libraries, clubs) are onboarded in person by our team, incl. which crisis topics they handle; no self-service sign-up |
| 21 | Crisis flow details: fixed warm sentence, threshold (only serious situations end the conversation), „To nie o to chodziło", agreed response time + escalation, 24/7 lines first outside working hours, data processing agreement with foundations |
| 22 | MVP uses Claude (credits); production plan (pitch): EU-hosted or local models + local speech-to-text behind `lib/ai/provider.ts` |
| 23 | Official `@anthropic-ai/sdk` instead of Vercel AI SDK: new model features (effort, structured outputs, refusal fallbacks) land there first, one fewer layer to debug in 24 h. Provider swap for the pitch stays our own interface in `lib/ai/provider.ts` |
| 24 | ~~Own phone sessions instead of Better Auth~~ — replaced by #27 |
| 25 | Schema additions in M1: `profiles.phone_enc`, `interview_sessions.status`, `events.geo`, `support_resources.sort_order`, `blocks.created_at`; new route `POST /api/auth/logout` |
| 26 | Seed data format = zod schemas in `db/seed/format.ts`: rows refer to each other by readable keys, dates relative to seeding time; `pnpm db:seed` wipes and reloads (= demo reset) |
| 27 | **Better Auth stays** (phone-number plugin, OTP only), not our own sessions: a known auth library reads better for the technology criterion and swapping login late in the 24 h would risk the demo. `profiles` is Better Auth's user table (UUID ids, fields mapped); the plugin is given the HMAC of the number as its `phoneNumber`, so the plain number is never stored (only the AES-GCM copy for share-phone); the E.164 number reaches `verifyOTP` → `PhoneVerifier` through AsyncLocalStorage. Better Auth's HTTP handler is not mounted: our `/api/auth/phone/*` routes call `auth.api`. Placeholder e-mail `<phone_hash>@phone.pomozesz.invalid` because Better Auth requires one |
| 28 | §21 clarifications from AI (additive): `draft-intro` `:id` may be an open announcement id; `/api/announcements/parse` may answer `{ draft: null, followUp: null, support: SupportSignal }` for a serious topic instead of a 422 (tell them apart with `"support" in data` or `data.draft === null`) |
| 29 | **Screens split by area** (20:18): backends were done and UI was the bottleneck, so each agent builds the screens for its own API; UI keeps onboarding, home, profile, layout, nav and shared components. Ownership in §11/§20, task tags in `milestones.md` |
| 30 | Phone sharing per side (C3 privacy bug): `connections.helper_phone_shared` + `senior_phone_shared` replace `phone_shared`; „Udostępnij numer telefonu” shares only the caller's own number, `Connection.phone` = the other person's number only after they shared it, new `Connection.myPhoneShared`. A senior's number never goes out without the senior's tap (R5) |
| 31 | Additive after C2/C3: `GET /api/support/callback?topic` → `{ available }` (EVT) so the support screen asks about a call-back only when a foundation handles the topic; `Connection.seniorAddressForm` so the volunteer sees „Zwracaj się: Pani Halino” |
| 32 | M7 org panel + support queue contracts (EVT request 21:20): types `OrgMembership`, `OrgEventInput`, `OrgEvent`, `OrgProposal`, `OrgSupportContact`, `ReportItem`; routes under `/api/org/` (only for members of that org, `requireOrgMember`); `reports.reviewed_at` so the report queue can be worked down |
| 33 | **Interview: follow-ups per need instead of a fixed count** (2026-12-06, replaces „max ~6 questions”): the model asks only for details missing to publish each need (roughly when, on site or by phone, what exactly), at most 1–2 follow-ups per need, never what the senior already said, never health details, money or address; when a need is complete the app asks one closing question in fixed wording and the senior's address form („Czy jest jeszcze coś, co sprawia Pani trudność albo co odkłada Pani na później? Na przykład naprawa w domu, zakupy albo sprawa w urzędzie.”); yes → next need, „nie, to wszystko” → cards. Safety cap 10 answers. „Wystarczy” and the support / 112 flow unchanged. Cards use the details the senior gave instead of guesses. The app never asks what the senior needs, only what is hard lately or put off (seniors don't know how to ask for help). Results title „Ktoś z sąsiedztwa może Pani pomóc”; no question counter; a note on the start and results screens that the assistant can misunderstand and it's worth checking before publishing. Code: AI, `lib/ai/**` on `ai/interview-follow-ups` |
