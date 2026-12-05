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
| `--color-control-border` (button / chip / card edge) | transparent | transparent | transparent | `#000` |
| `--color-danger` / container | `#a83630` / `#ffd9d2` | `#861213` | `#f2a89e` / `#57221e` | `#8b0000` / `#fff` |
| `--color-success` / container | `#236436` / `#d1f2d7` | `#085023` | `#9fd3a9` / `#1c3e24` | `#000` / `#fff` |
| `--color-focus` | `#1d4ed8` 3 px | same | `#93c5fd` | `#0000c8` 4 px |

Category chips: one quiet tone for all 12 categories (`--cat-fg` / `--cat-bg`); the icon and
name carry the meaning (§12.3), the 12 hues are gone.

### Type, spacing, shape, depth

| | Value |
|---|---|
| Faces | Atkinson Hyperlegible Next (all text); **digits 0–9 from the system sans** (`@font-face "Pz Digits"`, `unicode-range` U+0030–0039: Helvetica Neue / Segoe UI / Roboto / Arial), `font-variant-numeric: tabular-nums` |
| Base size | Młody 16 px, Standard 17 px, Prosty 20 px; × 1 / 1.25 / 1.5 for A / A+ / A++ |
| Scale | sm 0.875 · base 1 · lg 1.125 · xl 1.25→1.12 · 2xl 1.5×d · 3xl 1.875×d rem, where `--heading-damp` d = 1 / 0.88 / 0.76 (A / A+ / A++), Prosty 0.9 / 0.8 / 0.68 — headings grow less than body text |
| Spacing | 4 px increment; gaps 12 (Młody) / 16 (Standard) / 20 px (Prosty); cards p-4, p-5 from 640 px |
| Radius | containers 16 px, inputs 12 px, buttons 1.5 rem, chips 1 em — a pill on one line, a soft rectangle when the label wraps at A++; home tiles 28 px |
| Depth | no shadows anywhere; elevation = a lighter or darker tone |
| Tap targets | unchanged: 44 px, 56 px in Prosty |

## Changes per screen

- **Everywhere:** cards are tonal containers without edges or shadows; secondary buttons are
  filled-tonal pills; status badges and category chips are quiet tonal pills; dividers use
  `outline-variant`; selected choices = tonal fill + darker 3 px edge + check. The screen header
  keeps „Wróć” and „Pomoc / Zgłoś problem” on one row (help wraps inside its own box). Headings
  don't hyphenate. Digits are unslashed and tabular.
- **Bottom nav:** surface-container bar, active item = tonal pill behind the icon + bold label;
  labels no longer hyphenate („Wydarzenia” fits at A and A+). Unread badge in the action colour.
- **Home:** Prosty — „Porozmawiajmy” is the one filled extended action, „Wydarzenia” tonal,
  „Moje sprawy” neutral; icon above the title, so the title never splits. „Nowe dla Ciebie”
  moved below the main actions and made compact (smaller heading, tighter rows, „Oznacz
  wszystkie…” as a text button). Standard / Młody — the talk card is a neutral container with
  the filled „Porozmawiajmy” inside.
- **Events (list, home teaser, calendar day, suggestions):** agenda rows — weekday / day / month
  as a narrow leading label (day number in the action colour), no date box; in a narrow row
  (large text) the date becomes one line above the title. Calendar days are tonal, the picked day
  filled.
- **Event details:** sign-up panel is the warm accent container with the one filled action.
- **Suggestions (volunteer home, /ogloszenia):** „Dlaczego Ty?” is a quiet quote with an accent
  rule instead of a mint panel; actions are one filled button + „Nie tym razem” as a text
  button (was two full-width buttons). In „W okolicy” the per-card „Chętnie pomogę” is tonal, so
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

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: green.
- Accessibility: **0 findings** in all 240 page checks (6 variants incl. Prosty AAA and contrast)
  with the variant actually applied — see known gap 1.
- Screenshots: `before/` and `after/` (390×844, full page, 1×) — senior Zbigniew (Prosty·light·
  A++), volunteer Kuba (Standard·light·A), the interview screens with a throw-away senior; theme
  set for home, /wydarzenia, /ogloszenia. Variants are forced on `<html>` after load (the saved
  profile wins over the cookie), seeded profiles are never changed.

## Known gaps

1. **`pnpm test:a11y` on `main` no longer applies its variants for signed-in people.** Since
   071eee2 the saved profile wins over the `pz_prefs` cookie, which is the only thing the tool
   sets, so its „Prosty / contrast” checks run on the person's own view (Kuba = Młody light) and
   demand AAA from it. That fails on every branch, `main` included. I ran a local copy of the
   tool that also sets `<html data-*>` after load (not committed: `tools/` is Foundation's); with
   it: 0 findings. Fix for `main`: set the variant via `PATCH /api/me` for a throw-away user, or
   the same `<html>` override in `tools/a11y.ts`.
2. Digits come from the system font, so their shape differs per OS (Helvetica on macOS, Segoe UI
   on Windows, Roboto on Android); Atkinson's slashed zero was there on purpose (0 vs O for low
   vision) — the trade-off is visible in phone numbers too.
3. Bottom-nav labels at **A++** in Standard / Młody still break inside „Ogłoszenia” and „Wydarzenia” at 390 px
   (no width left for 5 items at 25 px text); A and A+ don't.
4. `/design-system` shows the new tokens through the old alias names in its swatch and contrast
   tables; the semantic `--color-*` names are documented here, not yet on the page.
5. Organization panel and printable history got the shared changes only (tokens, cards, buttons);
   no screen-specific pass.
