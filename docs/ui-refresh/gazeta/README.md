# Gazeta

Branch `ui-refresh/gazeta`. A visual refresh only: no screen, route, button, field, text or
flow was added or removed. The two exceptions Tomasz asked for on 2026-12-05 are loaders and
notifications in a corner sheet.

## The idea

Seniors read newspapers for sixty years, so the app reads like one. The page is paper, the
text is ink, and there is one accent colour, a dark oxblood used for kickers and „Dziękuję”.
Hairline rules separate the items; nothing is boxed. Headlines are set in a serif, and that is
where all the boldness goes: every page title sits on a thick rule like a masthead, and every
card title is a headline. Body text, buttons and fields stay in Atkinson Hyperlegible Next and
stay plain.

## Where it comes from

| Source | Principle taken (not the look) |
|---|---|
| Printed local dailies | Paper and ink, one spot colour, rules between items, kickers above headlines |
| News reading apps (Guardian, NYT) | A serif for headlines, a sans for UI, a strict list rhythm with no cards |
| Magazine pull quotes | „Dlaczego Ty?” and thank-you notes set as a quote with a rule on the left |
| Datelines | The date as a typographic element in the serif, not a coloured calendar block |

## Tokens

Semantic tokens in `styles/tokens.css` (`--color-*`). The names the components already used
(`--bg`, `--primary-base`, `--warm`, …) are mapped onto them, so a theme is only a list of
semantic colours. Ratios measured with the WCAG formula.

### Colour

| Token | Light | Prosty light | Dark | Contrast |
|---|---|---|---|---|
| `--color-paper` (page) | `#f8f4ec` | `#fcfaf5` | `#1c1a17` | `#ffffff` |
| `--color-paper-raised` (fields, sheet) | `#fffdf8` | `#fffdf8` | `#26231f` | `#ffffff` |
| `--color-paper-soft` (selected) | `#ede4d3` | `#efe7d8` | `#3a342c` (Prosty `#2c2721`) | `#ffffff` |
| `--color-ink` (text) | `#1b1916` 16.0 | `#17140f` 17.6 | `#f2ede3` 14.9 | `#000000` 21 |
| `--color-ink-muted` | `#4a443e` 8.8 | = ink | `#cfc6b8` 10.3 (Prosty = ink) | `#000000` |
| `--color-accent` (kickers, „Dziękuję”) | `#8c2a1c` 7.8 | `#7a2416` 9.6 | `#eba48e` 8.5 | `#000000` |
| `--color-action-primary` (main buttons) | ink, text `#fffdf8` 17.3 | ink | `#f2ede3`, text `#1c1a17` 14.9 | black, text white |
| `--color-rule` (hairlines, decorative) | `#d8cfc0` | `#b8ad99` | `#3d3730` | `#000000` |
| `--color-rule-strong` (masthead rule) | ink | ink | `#f2ede3` | `#000000` |
| `--color-border-field` | `#6e665c` 5.2 | `#4d463e` 8.9 | `#a39a8c` 6.3 | `#000000` |
| `--color-danger` | `#a61b1b` 6.9 | `#8f1515` 8.8 | `#f4a3a3` 8.8 | black (icon + words carry it) |
| `--color-success` | `#1e5631` 7.9 | `#174a28` 9.8 | `#93d6a7` 10.3 | black |
| `--color-focus` (3 px ring, 4 px in contrast) | `#1d4ed8` 6.1 | same | `#93c5fd` 9.6 | `#0000c8` 11.5 |

High contrast is now really black on white: no tinted surface anywhere, black buttons with
white text, black 2 px rules, no shadows, one blue 4 px focus ring. Only inline links in
running text are underlined; buttons and navigation are not.

### Type

| | Młody | Standard | Prosty |
|---|---|---|---|
| Body (Atkinson) | 16 px | 17 px | 20 px |
| × font switch | A ×1, A+ ×1.25, A++ ×1.5 | same | same |
| Headlines | system serif: Iowan Old Style → Charter → Georgia | same | same |
| h1 | `min(2.125rem, 0.5rem + 6.5vw)` | same | same |
| h2 | `min(1.5rem, 0.55rem + 5vw)` | same | same |
| h3 | `min(1.25rem, 0.6rem + 4vw)` | same | same |

The headline sizes are capped by the screen width. On a 390 px phone at A++, a page title is
about 40 px against 30 px body text, so „Porozmawiajmy” fits on one line and headlines don't
dwarf the text. Kickers are 0.8125 em, bold, upper case, tracked 0.08 em, in the accent.
Atkinson's zero is always slashed (no OpenType feature switches it off; checked), so dates,
times and phone numbers on buttons are set in the serif (`.dateline`).

### Space, shape, depth

| | Value |
|---|---|
| Spacing increment | 4 px (0.25 rem); screen gap 12 / 16 / 20 px (Młody / Standard / Prosty) |
| Radius | 4 px; 6 px in Prosty; Młody keeps pill buttons (§12.2) |
| Rules | 1 px hairline between items (2 px in Prosty and contrast); 3× under page titles |
| Shadow | none, except the open notifications sheet |
| Tap targets | 44 px, 56 px in Prosty (unchanged) |

## What changed per screen

- **Every screen:** page title on a thick rule; „Wróć” left and „Pomoc / Zgłoś problem” right in
  one strip. Help moves to its own right-aligned line when both don't fit, never under „Wróć”.
  Cards became ruled items. Category chips became kickers. Status pills became a short coloured
  rule with the words in ink.
- **Bottom nav:** paper background, ink rule on top. The active item has an accent bar above it
  and bold ink text. Labels never hyphenate („Wydarzenia”, not „Wydarze-nia”).
- **Home (`/`):** notifications moved into a bell in the top corner. It shows the unread count
  and opens a sheet on tap; Escape or a click outside closes it and focus returns to the bell.
  The list and „Przeczytane” work as before. The greeting is the masthead. In Prosty the main
  tile („Porozmawiajmy”) is set in ink and the other two are ruled entries with serif titles.
  None of them is green or rust any more.
- **Suggestions and nearby announcements:** „Dlaczego Ty?” is a pull quote (accent rule,
  kicker, serif). Each card has one row of actions instead of two full-width buttons:
  „Chętnie pomogę” / „Zobacz wydarzenie” at normal width and „Nie tym razem” as a plain text
  button. In „Ogłoszenia w okolicy” the full-width „Chętnie pomogę” is normal width too.
- **Events (list, home teaser):** the rust calendar block became a dateline: weekday kicker,
  day in the serif, month. At A++ on a phone it sits on one line above the title.
- **Event details, after-help, meeting tips, proposal sent:** the tinted rust boxes became
  sections ruled above and below (`.panel-rule`).
- **Chat, meeting time, „Umówione na”:** times in the serif.
- **History:** totals and entries are ruled items; the thank-you is a pull quote.
- **Support screen:** the fixed sentence is a serif quote with the accent rule. Phone numbers on
  „Zadzwoń” buttons are in the serif. „Zadzwoń 112” stays the only red block.
- **`/start`:** the app name is set as a masthead.
- **Loading:** every `LoadingState` shows its words plus a few grey „lines of type”. A new
  route loader (`app/(main)/loading.tsx`) appears as soon as a screen starts loading. The lines
  pulse gently in Młody and Standard and stay still in Prosty and with reduced motion.

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (112), `pnpm build`: green.
- `pnpm test:a11y`: 240 page checks, 0 findings. The first run found one: muted text on a
  selected choice was 6.7:1 in Prosty, so the muted ink was darkened to `#4a443e`.
- Screenshots in `before/` and `after/` (390 × 844, full page). Taken with Playwright in Chrome,
  with preset, theme and font forced in the page, so no seeded person's profile was changed.

## Known gaps

- Body digits in Atkinson still have the slashed zero. Only dates, times and phone numbers on
  buttons were moved to the serif.
- The serif is a system font, so it differs by platform (Iowan on Apple devices, Georgia on
  Windows). Both are fine at these sizes; the spacing was tuned on Iowan.
- `/design-system` and the organization panel (`/organizacja`) follow the tokens but got no
  layout pass. A few org screens still use bordered boxes.
- In Prosty at A++ on a phone, „Pomoc / Zgłoś problem” takes its own line below „Wróć”. That
  costs one line, but both stay big and the text stays visible.
- The bell sheet is a disclosure, not a dialog. It is tested with the keyboard (open, Escape,
  focus return), not yet with a screen reader.
