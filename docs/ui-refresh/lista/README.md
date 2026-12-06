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

### Type (Atkinson Hyperlegible Next, every glyph)

Atkinson's slashed zero stays everywhere: times, dates, distances, phone numbers, the OTP code. It
tells 0 from O for low-vision readers, which is why the face was picked. An earlier version of this
branch swapped the digits for the system font; that was reverted. Event times went from bold to
regular weight so a row of zeros doesn't look heavy; normal letter-spacing.

The preset × A / A+ / A++ size lives on `<html>` (`font-size: calc(var(--font-base) *
var(--font-scale))`, so Prosty A++ is 30 px). Between 52226bf and the review fix a base rule set
`font-size: 1rem` on `html` as well as `body`, which pinned every variant to 16 px and made Prosty
look like Standard in the screenshots. Fixed: `html` now only gets the page background.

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
  contrast). `PageHeader`: back (`‹ Wróć`) left; the bell and „Pomoc / Zgłoś problem” right, help
  under the bell; large title under them. In Prosty the bell shows the word „Powiadomienia”, so
  when back and bell don't fit (A++ on a phone) the bell and help move to their own line, still
  right-aligned. „Pomoc / Zgłoś problem” wraps only after „/”, never inside a word or between
  „Zgłoś” and „problem”; at 320 px A++ the bell drops its icon and keeps the word. Buttons: primary = filled tint, secondary = white with a 2 px
  tint outline, ghost (tertiary) = white with a grey 2 px outline and tint text; in contrast
  black/white with black outlines. Status badges are coloured text with an icon, not pills. Category chips are an icon
  square + quiet name. Empty / error states are plain groups (error keeps a danger outline).
- **Tab bar:** white with a hairline, labels on one line at every font size (no „Wydarze-nia”),
  badge in the tint.
- **Home:** large greeting; the main actions first. The big „Nowe dla Ciebie” box is gone from
  home: notifications moved behind the bell (below). Prosty: the three tiles are big list rows (icon square,
  title, hint, chevron); the title never breaks mid-word. At A++ on a phone the icon sits above the
  title and the chevron moves up beside the icon, so „Porozmawiajmy” gets the whole width.
- **Ogłoszenia (mine / nearby) and the volunteer suggestions:** one grouped list; each announcement
  is a row: category icon square + caption, title, „Prośba od …”, one quiet line of facts. A
  suggestion keeps its „Dlaczego Ty?” as one line (two at most; full in Prosty) and compact
  „Chętnie pomogę” / „Nie tym razem” side by side instead of two full-width buttons.
- **Ogłoszenie details:** grouped facts and offers; offers keep the big Prosty answer buttons.
- **Rozmowy:** conversations as rows; chat bubbles: mine in the tint, the other person's white;
  meeting tips and phone card as plain groups.
- **Wydarzenia:** Lista / Kalendarz as a segmented control; events as rows with the day number in
  the tint instead of a heavy date block. Time and place stay on their own lines with the clock
  and pin icons, as on `main`. Every row ends in a chevron and darkens while pressed; the title
  link stretches over the row, so the row has one accessible name (the title) and nothing
  interactive inside it. In Prosty on a phone the date sits on one line above the title with the
  chevron on that line, and rows use narrower side padding at A++ so „11:00–12:30” stays on one
  line; calendar days use the soft tint, not rust. Event details: the facts are one grouped list,
  sign-up box a plain group.
- **Potwierdź / Dziękuję, Historia, Profil, Pomoc, Rozmowa, Wsparcie, Start:** same groups; history
  totals as quiet groups, the thank-you in a grey quote box; profile links as one list; scam note
  and support message without tinted panels.
- **Choices:** `segmented` = track + thumb; `stack` = list rows with a check on the right; `chips` =
  quiet pills, chosen = soft tint + border + check.
- **High contrast:** black on white, black buttons with white text, 2 px black group borders, no
  tints, no shadows, 4 px focus ring; underline only for links inside running text.
- **Notifications bell** (`components/notifications-bell.tsx`): top right of every page header, the
  same spot on every screen. The unread count is a number on the bell, and the button's name is built
  from visible text plus screen-reader-only text: „Powiadomienia, 3 nowe” (Polish plural via
  `pl.nav.bellNew`). Prosty shows the word „Powiadomienia” next to the icon; „Start” in the Prosty
  menu keeps its unread info. The panel is a native modal `<dialog>`: a bottom sheet under 640 px,
  a panel under the bell on wide screens. Opening moves focus to its heading, Tab stays inside, Esc,
  „Zamknij” or a tap outside close it, and focus goes back to the bell. It sits in the top layer, so
  the bottom nav never covers it. Inside is the unchanged `NotificationsPanel` (same rows, same
  „Przeczytane” / „Oznacz wszystkie jako przeczytane”, same focus handling after each).
- **Loaders:** `app/(main)/loading.tsx` plus every `Suspense` fallback and `LoadingState` call now
  show a skeleton in the shape of the final screen (`page`, `list`, `form`, `chat` in
  `components/skeleton.tsx`). It stays invisible for the first 300 ms, so fast loads never flash. It
  is `role="status"`, `aria-busy="true"`, `aria-live="polite"` with „Wczytuję…” for screen readers;
  the pulse is `motion-safe` only and off in Prosty.
- **Sending buttons:** `Button` got a `pending` prop: disabled, a spinner before the label (static
  under reduced motion), `aria-busy`. Used on every button that sends something: proposals, event
  forms, sign-up / cancel, „Chętnie pomogę” / „Nie tym razem”, offer accept / decline, chat send,
  confirm / thanks / problem, report, profile save, onboarding steps, phone card. A second click
  while it waits does nothing.
- **Pressable vs link:** every action is filled or outlined with a ≥ 3:1 edge (tint 6.1:1, grey
  `--color-control-border` 5.2:1 on white) and has hover, pressed, focus and disabled states; no
  button is bare text. Navigation is a link look: tint + underline (help) or tint + chevron (back,
  rows). Tappable list rows carry a trailing chevron and darken while pressed. Before / after:
  [`before/standard-light-1__home.png`](before/standard-light-1__home.png) (notification list and
  suggestion card on home, flat text buttons) vs
  [`after/standard-light-1__powiadomienia.png`](after/standard-light-1__powiadomienia.png) (the
  same list in the bell's panel) and
  [`after/standard-light-1__ogloszenia.png`](after/standard-light-1__ogloszenia.png) (suggestion
  rows with outlined „Chętnie pomogę” / „Nie tym razem”).

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` green on the pushed commit.
- Accessibility: `tools/a11y.ts` rules (axe WCAG 2.2 AA + AAA contrast in Prosty / contrast, tap
  target size, visible focus) on every screen × 6 variants: **0 findings** (240 page checks, after
  the bell and loaders). Note for Foundation: the stock `pnpm test:a11y` sets the variant only through
  the `pz_prefs` cookie, but a signed-in person's saved profile wins over the cookie, so for
  signed-in roles it measures the person's own preset against the AAA thresholds of the Prosty /
  contrast variants (false findings on `main` too). The run above used a copy that also PATCHes the
  variant onto throw-away users' profiles; worth fixing in `tools/a11y.ts` on `main`.
- Reflow: every screen at 320, 390 and 1280 px in 3 presets × A / A+ / A++, no horizontal scroll
  and no clipped text (1026 page loads), re-run on the final commit after the font-size fix.
- Prosty A++ checked on a throw-away profile saved with `preset=prosty, fontScale=3`: `<html>` is
  `data-preset="prosty" data-font="3"`, root 30 px, page title 41.6 px, tap targets 56 px.
- Keyboard: the core loop from part 4 by keyboard only; the bell by keyboard in Standard and Prosty
  at 390 and 1280 px (reach, open, focus on heading, Tab stays inside, „Przeczytane” moves focus to
  the next row, Esc returns focus to the bell).

## Screenshots

`before/` (main at `8e8d997`) and `after/` hold the same 38 names, 390 × 844 full page at 1×:
13 screens in Prosty · light · A++ (senior) and Standard · light · A (volunteer), plus home,
Wydarzenia and Ogłoszenia in Młody · light, Standard · dark, Standard · contrast and Prosty ·
contrast · A++. `after/` also has `*__powiadomienia.png`: the bell's panel open (no „before” for
it; the list used to sit on home).

## WCAG 2.2 AA check

Every row of PROJECT.md §12.5, checked on this branch.

| Criterion | Status | How it was checked |
|---|---|---|
| 1.1.1 Text alternatives | ✓ | All icons `aria-hidden` next to visible text; the bell's name comes from text, not an icon. axe 0. |
| 1.3.1 Structure | ✓ | One `h1` per page (the large title), `h2` per group, groups are `ul`/`dl`; bell panel has an `h2` and `aria-labelledby`. axe 0. |
| 1.4.1 Colour not the only signal | ✓ | Status = icon + word; selected options get a check mark and a 2 px ring, not just the soft tint; unread count is a number. |
| 1.4.3 Contrast | ✓ | Ratios in the token table: body ≥ 4.5 everywhere, ≥ 7 in Prosty and contrast (secondary text = label colour there). axe with AAA rules in those variants: 0. |
| 1.4.11 Non-text contrast | ✓ | Control edges: tint 6.1, `--color-control-border` 5.2 (light), 5.2 (dark); segmented thumb has a 2 px tint ring; checkbox/radio rings use the control border. Hairline separators (`#d5d5dc`) only divide rows and carry no meaning; every tappable row also has a chevron and text. |
| 1.4.4 / 1.4.10 Resize and reflow | ✓ | Reflow script, 320 / 390 / 1280 px × 3 presets × 3 font sizes, 0 overflow; titles scale down at A+ / A++ so long Polish words fit at 320 px. |
| 1.4.12 Text spacing | ✓ | No fixed heights on text; rows and buttons use `min-height`. |
| 2.1.1 Keyboard | ✓ | Keyboard loop + bell script (above). |
| 2.2.1 Timing | ✓ | Unchanged; skeletons don't time out. |
| 2.3.3 Motion | ✓ | Skeleton pulse and spinner are `motion-safe` only, and off in Prosty; no scroll effects. |
| 2.4.1 Skip link | ✓ | „Przejdź do treści” still the first Tab stop (bell comes after it). |
| 2.4.3 / 2.4.7 Focus | ✓ | 3 px ring (4 px in contrast) on every control, inset inside groups so it isn't clipped; dialog moves focus to its heading and back to the bell. |
| 2.4.11 Focus not obscured | ✓ | `scroll-padding-bottom` = bottom nav; the bell panel is in the top layer above the nav. |
| 2.5.3 Label in name | ✓ | Bell name starts with its visible word („Powiadomienia, 3 nowe”); found and fixed during this work. |
| 2.5.7 Dragging | ✓ | No drag; the sheet closes by button, Esc or a tap, not a swipe. |
| 2.5.8 Target size | ✓ | `--tap` 44 / 56 px on all buttons, rows and segments; axe target-size 0. |
| 3.1.1 Language | ✓ | `lang="pl"` unchanged. |
| 3.2.6 Consistent help | ✓ | Bell and „Pomoc / Zgłoś problem” at the top right of every header in the same order. |
| 3.3.1 / 3.3.3 Errors | ✓ | Field errors unchanged (text next to the field); error state keeps a danger outline + icon + text. |
| 3.3.7 / 3.3.8 | ✓ | Flows unchanged. |
| 4.1.2 Name, role, value | ✓ | Native `button`, `dialog`, `input`; bell has `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`; pending buttons `disabled` + `aria-busy`. |
| 4.1.3 Status messages | ✓ | Skeletons are `role="status"` + polite live region; existing „Wysłano” / notification announcements untouched. |

## Slop check

`~/.claude/skills/slop-check`, VISUAL dimension, its `rg` passes on `app`, `components`, `styles`
(fonts pass also on the whole repo). Before = `main` at `8e8d997`.

| Pass | Before | After |
|---|---|---|
| `Inter|Roboto|Space Grotesk`, tracked files outside `docs/ui-refresh` | 117 | 117 |
| same, app / components / styles | 23 | 23 |
| purple / indigo gradients | 0 | 0 |
| `rounded-lg/xl/2xl`, 8/12/16 px radius literals | 0 | 0 |
| `shadow-md/lg/xl`, 0.1 black shadows | 0 | 0 |
| `whileInView`, fade-in reveals | 0 | 0 |
| `min-h-screen`, `100vh` | 0 | 0 |
| grain, `<Stars>`, hidden scrollbars | 0 | 0 |
| `grid-cols-3/4` | 1 | 1 |
| `shadow-(--shadow-card)` (same shadow on every card) | 4 | 0 |
| `border-2` (heavy outline on every box) | 46 | 27 |
| `rounded-(--radius)` | 43 | 49 |
| distinct hex values in `tokens.css` | 69 | 70 |

What the numbers mean:

- The font hits are not Inter or Roboto as the face: they are the word „Interview” (component and
  type names). No change from `main`.
- `grid-cols-3` is the three state samples on `/design-system`, an internal page, not a card grid.
- `rounded-(--radius)` went up because grouped lists replaced boxes with their own radii; the
  radius is per preset (12 / 14 px), and buttons, segments and chips each use a different one.
- Hex count +1 is the separate Prosty dark soft tint.
- One tell stays, confirmed: stock lucide line icons at their default 2 px stroke, used in 52 files
  and in every icon square. Anyone who has seen a shadcn starter recognises them. Drawing our own
  set is out of scope for a presentation-only overnight pass, so it is listed here and not fixed.

## Known gaps

- „Dlaczego Ty?” in suggestions is clamped to two lines in Młody / Standard (full in Prosty and on
  the details screen); a strict „one line” would hide most of the reason.
- In Prosty A++ on a phone the header takes three short lines before the title (back; bell;
  „Pomoc /” „Zgłoś problem”). Nothing overlaps or breaks mid-label, but it is tall.
- Rows that hold buttons (announcement and suggestion rows, notifications) are not whole-row links:
  the title is the link, with its own chevron and pressed state, so buttons never sit inside a
  link.
- `history-statement` (printable) and `preset-preview` (onboarding previews) kept their own print /
  preview styling.
- Organization panel screens only got the global changes (tokens, cards, buttons), no list rework.
