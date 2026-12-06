# „Tonalny” — tonal surfaces from one warm seed

**Branch:** `ui-refresh/tonalny` · presentation only (no screens, texts, routes or flows added or
removed).

## The idea

One warm seed colour, terracotta (OKLCH hue 45), generates the whole palette. Surfaces and
containers differ by **tone**, not by borders or shadows, so a screen reads as a few calm layers
instead of a stack of outlined boxes. Every action except one is a filled-tonal pill. The
boldness goes to a single filled action per screen: on the home page „Porozmawiajmy” is the one
big extended action. Events read like a calendar agenda, with a compact date label at the start
of each row. Dark is the same seed at other tones. High contrast drops tones entirely: black on
white, real black edges.

**Inspiration (principles, not looks):** Material 3 / Material You as used in Google Calendar
and Gmail — a palette from one seed colour, tonal elevation instead of shadows, filled-tonal
buttons, one extended action per screen, the agenda list's leading date.

## Tokens

All in `styles/tokens.css`. Semantic names are new (`--color-*`); the old names (`--bg`,
`--surface`, `--primary-base`, `--warm`, …) are aliases so every screen keeps working.

### Colour roles per theme

| Role | Light (Młody / Standard) | Prosty light (AAA) | Dark | Contrast |
|---|---|---|---|---|
| `--color-surface` (page) | `#fef9f4` | `#fffef9` | `#120f0c` | `#ffffff` |
| `--color-surface-container-low` | `#f7f3ee` | `#f7f3ee` | `#1b1814` | `#ffffff` |
| `--color-surface-container` (cards) | `#f0ece7` | `#f0ece7` | `#211d1a` | `#ffffff` |
| `--color-surface-container-high` (quiet fills, chips) | `#eae5e1` | `#e8e4df` | `#292622` | `#ffffff` |
| `--color-on-surface` | `#1d1a17` (16.6:1) | `#14110e` (18.6) | `#ebe7e2` (15.5) | `#000000` (21) |
| `--color-on-surface-variant` | `#554b43` (8.1) | = on-surface | `#cdc2b9` (10.9) | `#000000` |
| `--color-action-primary` / on | `#9d4616` / `#fff` (6.3) | `#7d2800` / `#fff` (9.7) | `#f2a07c` / `#3c1401` (7.8); Prosty `#f6b293` | `#000` / `#fff` |
| `--color-action-tonal` / on | `#f6dbcf` / `#301c13` (12.3) | `#f6dbcf` / `#28150c` (13.3) | `#433129` / `#f7e3da` (9.9) | `#fff` / `#000` + black edge |
| `--color-container-accent` / on | `#ffd7bf` / `#4a200c` (10.5) | `#ffd7bf` / `#441b06` (11.2) | `#572913` / `#ffdbca` (9.4); Prosty `#4d2210` | `#fff` / `#000` |
| `--color-outline` (inputs) | `#71665e` (5.3) | `#5d534b` (7.4) | `#9b9087` (6.1) | `#000` |
| `--color-outline-variant` (dividers) | `#dacfc6` | `#c7bbb2` | `#4a4039` | `#000` |
| `--color-control-border` (card / chip edge) | transparent | transparent | transparent | `#000` |
| `--color-control-edge` (edge of every unfilled control) | `#84786f` (4.1 page, 3.7 card, 3.3 tonal fill) | same | `#90847a` (5.3 / 4.6 / 3.4) | `#000` |
| `--color-danger` / container | `#a83630` / `#ffd9d2` | `#861213` | `#f2a89e` / `#57221e` | `#8b0000` / `#fff` |
| `--color-success` / container | `#236436` / `#d1f2d7` | `#085023` | `#9fd3a9` / `#1c3e24` | `#000` / `#fff` |
| `--color-focus` | `#1d4ed8` 3 px | same | `#93c5fd` | `#0000c8` 4 px |

Category chips: one quiet tone for all 12 categories (`--cat-fg` / `--cat-bg`); the icon and
name carry the meaning (§12.3), the 12 hues are gone.

### Type, spacing, shape, depth

| | Value |
|---|---|
| Faces | Atkinson Hyperlegible Next for everything, digits included — its slashed zero stays (0 vs O for low-vision readers); `font-variant-numeric: tabular-nums` only aligns widths |
| Base size | Młody 16 px, Standard 17 px, Prosty 20 px; × 1 / 1.25 / 1.5 for A / A+ / A++ |
| Scale | sm 0.875 · base 1 · lg 1.125 · xl 1.25→1.12 · 2xl 1.5×d · 3xl 1.875×d rem, where `--heading-damp` d = 1 / 0.88 / 0.76 (A / A+ / A++), Prosty 0.9 / 0.8 / 0.68 — headings grow less than body text |
| Spacing | 4 px increment; gaps 12 (Młody) / 16 (Standard) / 20 px (Prosty); cards p-4, p-5 from 640 px, p-3 at A++ and in Prosty A+; page gutter 1 rem, 0.75 rem at A++ |
| Radius (by role, px so A++ doesn't inflate it) | panels and dialogs 16 px · cards and list rows 12 px (10 px in Prosty) · inputs and small controls 10 px · home tiles and the sheet's top corners 20 px · buttons 22 px (a pill at 44 px, a rounded rectangle when the label wraps) · chips 1 em (a pill on one line) |
| Depth | no shadows anywhere; elevation = a lighter or darker tone |
| Tap targets | unchanged: 44 px, 56 px in Prosty |
| Bottom nav height | `--bottom-nav-h` = the bar's real height (+2 px edge; taller at A++), so `scroll-padding-bottom` keeps focus visible |

## Changes per screen

- **Everywhere:** cards are tonal containers without edges or shadows; status badges and
  category chips are quiet tonal pills; dividers use `outline-variant`; selected choices = tonal
  fill + darker 3 px edge + check. The screen header: „Wróć” left and the bell (the one pill)
  right on the first row; „Pomoc / Zgłoś problem” is a link with its icon on one line, after
  them when there is room, else on the second row from the content edge. (Prosty A++ is the one
  case with three rows: „Wróć” and the bell with its word don't fit side by side.) Headings don't hyphenate. Digits are tabular (aligned), still Atkinson's.
- **Buttons look like buttons, links like links:** filled (the one main action), filled-tonal
  with a 3:1 edge (secondary), outlined with a 3:1 edge (small and tertiary: „Przeczytane”, „Nie
  tym razem”, „Oznacz wszystkie…”, „Wróć”, icon buttons). `link` is navigation only
  (accent + underline); the four actions that used it („Cofnij”, „Zmień odpowiedź” ×2, „To nie o
  to chodziło”) are outlined buttons now. Notification items are links with a trailing arrow.
  Pressed = 1 px nudge, hover = darker tone, disabled 60 %. Pair:
  `before|after/buttons-notifications.png`, `before|after/buttons-suggestion.png`.
- **Bottom nav:** surface-container bar, active item = tonal pill behind the icon + bold label;
  labels no longer hyphenate („Wydarzenia” fits at A and A+). Unread badge in the action colour.
- **Home:** Prosty — „Porozmawiajmy” is the one filled extended action, „Wydarzenia” tonal,
  „Moje sprawy” neutral; icon above the title, so the title never splits. Standard / Młody — the
  talk card is a neutral container with the filled „Porozmawiajmy” inside. The big „Nowe dla
  Ciebie” box is gone from the home: it lives behind the bell (below).
- **Notifications bell (new, allowed by addendum 2):** in every page header, top right, before
  „Pomoc”. Shows the unread count as a number; its name is built from its content: „Powiadomienia
  3 nowe” / „Powiadomienia nic nowego”; Prosty shows the word „Powiadomienia”, not an icon alone.
  `aria-expanded`, `aria-controls`, `aria-haspopup="dialog"`. Opens a native modal `<dialog>`:
  a sheet from the bottom on phones (≤ 85 % of the screen), a panel at the top right on wide
  screens. Focus goes to its heading, Tab loops inside, Esc and „Zamknij” close it, focus returns
  to the bell. Inside: the same list as before (each item's link, „Przeczytane”, „Oznacz
  wszystkie…”, the „Wszystko przeczytane.” status) plus an empty state. The bottom-nav badge on
  „Start” stays.
- **Loading (new, allowed by addendum 2):** `LoadingState` is a skeleton shaped like what is
  coming — `list` (cards), `detail` (title, facts, a panel), `form` (labels, fields, a button) or
  `message` (the visible „Myślę…”-type line for AI waits) — invisible for the first 300 ms with
  its space reserved, so fast loads don't flicker and nothing jumps; `role="status"`,
  `aria-busy="true"`, one polite `pl.states.loading`. Bars pulse only with motion allowed and
  never in Prosty. `app/(main)/loading.tsx` uses it for route changes. Every sending button
  (Opublikuj, Wyślij, Chętnie pomogę's offer, Tak/Nie, Zapisz się / Wypisz się / Cofnij,
  Dziękuję, Udostępnij numer, Odwołaj, settings and profile saves, sign-in steps, reports, org
  actions) uses `Button pending`: disabled (no double submit), `aria-busy`, a spinner replaces
  its icon, the label stays the same.
- **„Wszystkie wydarzenia”** (home teaser): a left-aligned link, the arrow right after the last
  word.
- **Events (list, home teaser, calendar day, suggestions):** agenda rows — weekday / day / month
  as a narrow leading label (day number in the action colour), no date box; in a narrow row
  (large text) the date becomes one line above the title. Calendar days are tonal, the picked day
  filled.
- **Event details:** sign-up panel is the warm accent container with the one filled action.
- **Suggestions (volunteer home, /ogloszenia):** „Dlaczego Ty?” is a quiet quote with a thin
  neutral rule instead of a mint panel; actions are one filled button + an outlined „Nie tym
  razem” (was two full-width buttons). In „W okolicy” the per-card „Chętnie pomogę” is tonal, so
  only suggestions carry a filled action.
- **Chat:** bubbles are tonal (mine = action-tonal, theirs = container) with a tail corner.
  Meeting tips moved from an accent block to a neutral container.
- **After-help, proposals, history, /pomoc, support screen:** coloured edges → tonal containers
  (accent for „Dziękuję” and sign-up, success / danger containers for results and the emergency
  card).
- **High contrast:** pure black on white, no tinted surface anywhere, black 2 px edges on cards,
  chips and tonal buttons (3 px on the extended action and selected choices), black filled
  actions with white text, 4 px blue focus ring, underline only on links inside running text.

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (112), `pnpm build`: green.
- axe (`tools/a11y.ts`, every screen × Standard light / dark / contrast, Prosty light A++ / dark
  / contrast A++, AAA in Prosty and contrast, targets, focus ring): **0 findings in 240 page
  checks** with the variant actually applied — see known gap 1.
- Screenshots: `before/` and `after/` (390×844, full page, 1×) — senior Zbigniew (Prosty·light·
  A++), volunteer Kuba (Standard·light·A), the interview screens with a throw-away senior; theme
  set for home, /wydarzenia, /ogloszenia; plus the buttons pair. Variants are forced on `<html>`
  after load (the saved profile wins over the cookie); seeded profiles are never changed.

## WCAG 2.2 AA check (PROJECT.md §12.5, row by row)

Manual checks ran as a Playwright script over 13 screens × 6 variants plus the extra widths
(143 page loads); results below are for this branch.

| Criterion | Status | How it was checked |
|---|---|---|
| 1.1.1 Text alternatives | ✔ | axe; icon-only buttons keep an accessible name (bell: name from content) |
| 1.3.1 Structure | ✔ | script: exactly one h1 and no skipped heading level on every screen × variant; axe landmarks / lists / labels; markup edits only added non-semantic wrappers |
| 1.4.1 Colour not the only signal | ✔ | by design: categories = icon + name (now one colour for all), statuses = icon + text, selected choice = check + 3 px edge, active nav = pill shape + bold, errors = icon + text, unread = a number |
| 1.4.3 Contrast | ✔ | token table above (ratios computed); axe `color-contrast` + `color-contrast-enhanced` (AAA in Prosty and contrast) |
| 1.4.11 Non-text contrast | ✔ | script: every button, input, select, choice chip and plain button — fill or edge ≥ 3:1 against what's behind it — **0 below 3:1** in 6 variants; focus ring 6.4 / 10.6 / 11.5:1 |
| 1.4.4 / 1.4.10 Resize and reflow | ✔ | script: no horizontal scroll at 320 px (Prosty A++, Standard A++) and at 640 px with A++ (= 1280 px at 200 %) on all 13 screens |
| 1.4.12 Text spacing | ✔ | script: line-height 1.5, letter 0.12 em, word 0.16 em, paragraph 2 em injected — no horizontal overflow at 390 px (Standard A, Prosty A++); no fixed heights on text containers (the nav pill holds only an icon) |
| 2.1.1 Keyboard | ✔ | bell dialog driven by keyboard only (open, Tab loop, Esc); earlier keyboard runs by UI-p4 unaffected (markup roles unchanged) |
| 2.2.1 Timing | ✔ | nothing auto-dismisses; the skeleton waits 300 ms before showing, never hides anything |
| 2.3.3 Motion | ✔ | script with a 2.5 s delayed request: skeleton visible, **0 animated elements** in Prosty and with `prefers-reduced-motion`; spinners static there too |
| 2.4.1 Skip link | ✔ | script: first Tab lands on „Przejdź do treści” on every screen × variant |
| 2.4.3 / 2.4.7 Focus | ✔ | axe focus-ring check (tool); one 3 px / 4 px ring in all themes; dialog moves focus to its heading and back to the bell |
| 2.4.11 Focus not obscured | ✔ | script: 40 Tab stops on 4 screens × Standard A / A++ / Młody A+ — no focused element under the bottom nav (after fixing `--bottom-nav-h` to the bar's real height); the dialog sits in the top layer above the nav |
| 2.5.7 Dragging | ✔ | no drag interactions added |
| 2.5.8 Target size | ✔ | tool's target check (≥ 44 / 56 px); bell 86×47 px (Standard), 293×84 px (Prosty A++) |
| 3.1.1 Language | ✔ | unchanged `lang="pl"` |
| 3.2.6 Consistent help | ✔ | script: „Powiadomienia” then „Pomoc / Zgłoś problem”, top right, on every screen × variant |
| 3.3.1 / 3.3.3 Errors | ✔ | unchanged components (error text + icon next to the field) |
| 3.3.7 / 3.3.8 | ✔ | sign-in flow untouched (only button styles) |
| 4.1.2 Name, role, value | ✔ | native `<button>`, `<dialog>`; `aria-expanded`, `aria-controls`, `aria-busy` on pending buttons |
| 4.1.3 Status messages | ✔ | loading = `role="status"` + one polite text; existing status messages kept (markup unchanged) |

## Slop check (visual dimension, `app/ components/ styles/`)

| Pass | `main` (before) | this branch | Reading |
|---|---|---|---|
| `Inter\|Roboto\|Space Grotesk` | 23 lines | 23 lines | all `setInterval` / `Interview…` identifiers; no font from the list is used |
| purple / indigo gradients | 0 | 0 | — |
| `rounded-lg\|xl\|2xl\|radius 8/12/16px` | 0 | 0 | radius by role: panels 16 (23 uses), cards / rows 12 (16), small controls 10 (7), buttons 22 (5), chips 1 em (3), tiles / sheet 20 (2) |
| `shadow-md\|lg\|xl\|rgba(0,0,0,.1)` | 0 | 0 | plus the token shadow on cards: 4 → **0** (depth is tone now) |
| `whileInView\|animate-fade\|data-aos\|.reveal` | 0 | 0 | the only motion: skeleton pulse and pending spinner (state changes), off in Prosty / reduced motion |
| `min-h-screen\|100vh` | 0 | 0 | — |
| `grid-cols-3/4` | 1 | 1 | `/design-system` loading / empty / error trio — three real peers |
| distinct hex in `tokens.css` | 69 | 62 | all behind semantic `--color-*` names |

Judgment pass: one idea (tone from one seed) applied everywhere; boldness only on the one filled
action per screen; no emoji markers, no centred layouts, no gradients, no illustrations. Fixed
during the check: the accent bars beside „Dlaczego Ty?” and the after-help quotes (an accent bar on
a rounded card) are now thin neutral quote rules. After the review the one-radius tell is gone (six roles, see the
token table; no 28 px corners left). **Remaining confirmed tell: 1** — most containers still share
the same p-4 / p-5 padding; tone and size carry the hierarchy. Verdict: reads as made by a
person.

## Known gaps

1. **`pnpm test:a11y` on `main` no longer applies its variants for signed-in people.** Since
   071eee2 the saved profile wins over the `pz_prefs` cookie, which is the only thing the tool
   sets, so its „Prosty / contrast” checks run on the person's own view (Kuba = Młody light) and
   demand AAA from it. That fails on every branch, `main` included. I ran a local copy of the
   tool that also sets `<html data-*>` after load (not committed: `tools/` is Foundation's); with
   it: 0 findings. Fix for `main`: set the variant via `PATCH /api/me` for a throw-away user, or
   the same `<html>` override in `tools/a11y.ts`.
2. Bottom-nav labels at **A++** in Standard / Młody still break inside „Ogłoszenia” and
   „Wydarzenia” at 390 px (no width left for 5 items at 25 px text); A and A+ don't.
3. Pending buttons announce themselves through `aria-busy` and the disabled state; some screen
   readers say nothing until the result's own status message arrives (all those screens already
   have one).
4. The bell's dialog is modal on wide screens too (a panel at the top right, not a non-modal
   popover), so the page behind is inert while it's open.
5. `/design-system` shows the new tokens through the old alias names in its swatch and contrast
   tables; the semantic `--color-*` names are documented here, not yet on the page.
6. Organization panel and printable history got the shared changes only (tokens, cards, buttons);
   no screen-specific pass.
