# UI refresh „Lista” (branch `ui-refresh/lista`)

## The idea

The whole app becomes a set of quiet, native-feeling **grouped lists**: white groups on a soft grey
page, rows divided by hairlines, a chevron on everything that opens something, and **one tint
colour** for every action. The only bold move is the **large, left-aligned page title**; everything
under it is calm (small grey captions, secondary text, no shadows, no tinted panels). Cards that all
looked the same became list rows, the rust/mint/pink accents are gone, and the dark theme uses true
dark greys. High contrast is pure black on white with black buttons.

## Inspiration (principles, not looks)

| App | Principle taken |
|---|---|
| Apple Settings | Grouped inset lists on a grey page; hairline separators; chevrons for „opens something”; icon squares carry colour, text stays neutral. |
| Apple Health | Large bold titles as the one strong typographic element; summary numbers in quiet groups. |
| Apple Reminders | One tint per screen for actions; compact rows with a single secondary line. |
| iOS segmented controls | Lista / Kalendarz, filters and the font size as one grey track with a white thumb. |

Nothing is copied: own colours (the app's teal), own font (Atkinson Hyperlegible Next), no system
glyphs or assets.

## Tokens (`styles/tokens.css`)

Semantic names first; the older names the screens use (`--bg`, `--surface`, `--warm` …) are aliases.
`--warm` now points at the action tint and `--warm-soft` at the quiet fill, which removes the second
accent hue from every screen without touching their markup.

### Colour (contrast ratios computed with the WCAG formula)

| Token | Light | Light · Prosty | Dark | High contrast |
|---|---|---|---|---|
| `--color-page` (grouped background) | `#f2f2f6` | `#f2f2f6` | `#0c0c0e` | `#ffffff` |
| `--color-group` (rows, cards) | `#ffffff` | `#ffffff` | `#1c1c1f` | `#ffffff` |
| `--color-fill` (track, quiet buttons) | `#e8e8ed` | `#e8e8ed` | `#2a2a2e` | `#ffffff` |
| `--color-label` | `#111114` (18.8 on group) | same | `#f4f4f6` (17.8) | `#000000` (21) |
| `--color-label-secondary` | `#5c5c66` (5.9 on page) | = label (AAA) | `#a9a9b2` (7.3) | `#000000` |
| `--color-separator` | `#d5d5dc` (decorative) | same | `#38383d` | `#000000` |
| `--color-action-primary` (the one tint) | `#0f6e64` (6.1 on group) | `#0a524b` (8.1 on page) | `#4fd1be` (9.1 on group) | `#000000` |
| `--color-on-action` | `#ffffff` (6.1) | `#ffffff` (9.0) | `#04302a` (7.7) | `#ffffff` |
| `--color-action-soft` (selected) | `#ddefea` | `#ddefea` (tint on it 7.6) | `#123a35` | `#ffffff` |
| `--color-danger` | `#b42318` (6.6) | `#8e1b12` (8.1) | `#ff9a90` (8.3) | `#7f1d1d` (10.0) |
| `--color-success` | `#17683a` (6.8) | `#0f5130` (8.4) | `#86e0a6` (10.7) | `#000000` |
| `--color-control-border` | `#6c6c74` (5.2) | `#4a4a52` | `#8e8e96` (5.2) | `#000000` |
| `--color-focus` (3 px ring, 4 px in contrast) | `#1d4ed8` (6.0) | `#1e3a8a` (9.3) | `#8ab4ff` (8.1) | `#0000c8` (11.5) |
| `--group-border` | none | none | none | `2px solid #000` |
| Shadows | none | none | none | none |

Category colours (`--cat-N-fg/bg`) stay, but only inside small icon squares; the category name is
quiet secondary text. In high contrast the squares are black-outlined and white.

### Type (Atkinson Hyperlegible Next; digits from the system UI font)

Atkinson's slashed zero made times read „1Ø:ØØ”. A `@font-face` with `unicode-range: U+0030-0039`
takes only the digits 0–9 from the system font (Helvetica Neue / Segoe UI / Roboto / Arial), so
„10:00” reads plainly; everything else stays Atkinson. Numbers are tabular.

| | Młody | Standard | Prosty |
|---|---|---|---|
| Base size (×1 / ×1.25 / ×1.5 for A / A+ / A++) | 16 px | 17 px | 20 px |
| Line height | 1.45 | 1.5 | 1.55 |
| **Large title** (`.lista-title`, 700, −0.02 em) | 2.25 rem | 2.125 rem | 1.875 rem |
| Title scale at A+ / A++ (titles grow less than text) | ×0.86 / ×0.74 | same | same |
| Section heading (`text-xl` / `text-2xl`) | 1.25 / 1.375 rem | same | same |
| Body / secondary / caption | 1 / 0.9375 / 0.8125 rem | same | same |
| Tab bar labels | max 13 px, one line, no hyphenation | same | (no tab bar) |

### Space, shape, size

| | Młody | Standard | Prosty |
|---|---|---|---|
| Spacing grid | 4 px (0.25 rem) | 4 px | 4 px |
| Gap between groups (`--gap`) | 1.5 rem | 1.75 rem | 2 rem |
| Row padding (`--row-pad-x/y`) | 1 / 0.75 rem | 1 / 0.75 rem | 1 / 0.875 rem |
| Group radius (`--radius`) | 14 px | 12 px | 14 px |
| Button radius | pill (Młody's mark) | 12 px | 14 px |
| Segmented thumb radius | 9 px | 9 px | 9 px |
| Tap target (`--tap`) | 44 px | 44 px | 56 px |

## Changes per screen

- **Everywhere:** grey page + white groups; `Card` lost its border and shadow (2 px black in
  contrast). `PageHeader`: back (`‹ Wróć`) left and help right on one row that never wraps under
  each other (help wraps inside itself at A++); large title under them. Buttons: primary = tint,
  secondary = grey fill with tint text, ghost = tint text; in contrast black/white with black
  outlines. Status badges are coloured text with an icon, not pills. Category chips are an icon
  square + quiet name. Empty / error states are plain groups (error keeps a danger outline).
- **Tab bar:** white with a hairline, labels on one line at every font size (no „Wydarze-nia”),
  badge in the tint.
- **Home:** large greeting; the main actions first, „Nowe dla Ciebie” after them as a grouped list
  with „Przeczytane” at each row's end. Prosty: the three tiles are big list rows (icon square,
  title, hint, chevron); the title never breaks mid-word (at A++ on a phone the icon moves above).
- **Ogłoszenia (mine / nearby) and the volunteer suggestions:** one grouped list; each announcement
  is a row: category icon square + caption, title, „Prośba od …”, one quiet line of facts. A
  suggestion keeps its „Dlaczego Ty?” as one line (two at most; full in Prosty) and compact
  „Chętnie pomogę” / „Nie tym razem” side by side instead of two full-width buttons.
- **Ogłoszenie details:** grouped facts and offers; offers keep the big Prosty answer buttons.
- **Rozmowy:** conversations as rows; chat bubbles: mine in the tint, the other person's white;
  meeting tips and phone card as plain groups.
- **Wydarzenia:** Lista / Kalendarz as a segmented control; events as rows with the day number in
  the tint instead of a heavy date block (in Prosty on a phone the date sits on one line above the
  title); calendar days use the soft tint, not rust. Event details: the facts are one grouped list,
  sign-up box a plain group.
- **Potwierdź / Dziękuję, Historia, Profil, Pomoc, Rozmowa, Wsparcie, Start:** same groups; history
  totals as quiet groups, the thank-you in a grey quote box; profile links as one list; scam note
  and support message without tinted panels.
- **Choices:** `segmented` = track + thumb; `stack` = list rows with a check on the right; `chips` =
  quiet pills, chosen = soft tint + border + check.
- **High contrast:** black on white, black buttons with white text, 2 px black group borders, no
  tints, no shadows, 4 px focus ring; underline only for links inside running text.

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` green.
- Accessibility: `tools/a11y.ts` rules (axe WCAG 2.2 AA + AAA contrast in Prosty / contrast, tap
  target size, visible focus) on every screen × 6 variants: **0 findings** (240 page checks). Note:
  the stock `pnpm test:a11y` sets the variant only through the `pz_prefs` cookie, but a signed-in
  person's saved profile now wins, so for signed-in roles it measures the person's own preset
  against the AAA thresholds of the Prosty / contrast variants (false findings on `main` too). The
  run above used a copy that also sets the variant on throw-away users' profiles; worth fixing in
  `tools/a11y.ts` on `main` (Foundation).
- Reflow: every screen at 320, 390 and 1280 px in 3 presets × A / A+ / A++.

## Known gaps

- „Dlaczego Ty?” in suggestions is clamped to two lines in Młody / Standard (full in Prosty and on
  the details screen); a strict „one line” would hide most of the reason.
- „Pomoc / Zgłoś problem” takes three short lines in Prosty A++ at 390 px (it no longer drops under
  „Wróć” or breaks mid-word).
- `history-statement` (printable) and `preset-preview` (onboarding previews) kept their own print /
  preview styling.
- Organization panel screens only got the global changes (tokens, cards, buttons), no list rework.
