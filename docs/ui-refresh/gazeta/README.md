# Gazeta

Branch `ui-refresh/gazeta`. A visual refresh only: no screen, route, button, field, text or
flow was removed, and nothing was added except the two things Tomasz allowed on 2026-12-05:
loaders, and notifications behind a bell. Their few new strings are new keys in `nav`
(„Powiadomienia”, „Zamknij”, „Nie masz nowych powiadomień.”); every other text is unchanged.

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
Atkinson's zero is always slashed („6Ø0 m”) and no OpenType feature switches it off (checked).
So a small `@font-face` („Pz Figures”) takes only the digits 0–9 from the same system serif and
sits first in the body font stack: every number in the app reads „600 m”, „10:00”, while the
letters stay Atkinson. Dates and times in lists are also set fully in the serif (`.dateline`).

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
- **Notifications (every screen):** the big „Nowe dla Ciebie” box at the top of home is gone;
  the same list now opens from a bell at the top right of every page header, just right of
  „Pomoc / Zgłoś problem”. The bell shows the unread count as a number, and its accessible name
  says it („Powiadomienia, 3 nowe”). In Prosty it also shows the word „Powiadomienia”. The
  list opens in a modal `<dialog>`: a bottom sheet on phones, a panel under the bell on wider
  screens. Focus goes to the list heading, Tab wraps inside, and Esc, „Zamknij” or a tap
  outside close it, with focus back on the bell. Every item, link, „Przeczytane” and „Oznacz
  wszystkie jako przeczytane” works as before. The count on „Start” in the bottom nav stays.
- **Home (`/`):** the greeting is the masthead. In Prosty the main tile („Porozmawiajmy”) is
  set in ink and the other two are ruled entries with serif titles; none of them is green or
  rust any more.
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
- **Loading:** `LoadingState` (used everywhere, no per-screen spinners) shows a skeleton in
  the shape of the screen: ruled list items, a detail page or a form (`layout`). It appears
  only after 300 ms, so fast loads don't flicker. The container is `aria-busy` with one polite
  status text (`pl.states.loading`) for screen readers. Route loaders: `app/(main)/loading.tsx`
  (list shape) and detail-shaped ones in `ogloszenia/[id]`, `wydarzenia/[id]`, `rozmowy/[id]`
  and `potwierdz/[id]`. The grey lines pulse gently in Młody and Standard and stay still in
  Prosty and with reduced motion.
- **Sending:** buttons that send something get `pending`: disabled, `aria-busy`, a small
  spinner next to the unchanged label, so a double tap can't send twice. That covers
  „Opublikuj”, „Tak, zgadzam się” / „Nie, dziękuję”, „Wyślij” (chat, offer, proposal, report),
  „Zapisz się” / „Wypisz się” / „Pomogę przy wydarzeniu”, „Tak, odbyła się”, „Dziękuję”,
  „Udostępnij numer telefonu” / „Odwołaj” confirmations, settings and profile saves, sign-in
  and onboarding steps, „Tak” on the support call-back. The spinner is static in Prosty and
  with reduced motion.
- **Buttons look like buttons:** every action is filled (primary, warm, danger) or outlined
  with a border of at least 3:1 (secondary 2 px, tertiary `ghost` 1.5 px), with padding, the
  44 / 56 px target, and hover, pressed, focus and disabled states. „Przeczytane”, „Nie tym
  razem”, „Oznacz wszystkie…”, „Wróć”, „Pomoc / Zgłoś problem” and the bell were bare text
  and are outlined now. Only links that go somewhere look like links: ink text with an accent
  underline, or a headline with a trailing arrow. Three actions that used the link style
  („Cofnij” on an event, „Zmień odpowiedź”, „To nie o to chodziło”) are buttons now.
  Before/after: `before/buttons-before--home-notifications-and-suggestion.png` →
  `after/buttons-after--home-suggestion.png` and `after/buttons-after--notifications-open.png`.

## Review fixes (orchestrator review of 9753549)

- „Nie tym razem”, „Przeczytane”, „Oznacz wszystkie…”: outlined buttons (done in `2aa374f`).
- Icons put back where the first pass hid them at A++ on a phone: the Prosty home tiles (chat,
  calendar, folder; now above the title on narrow screens) and the clock and pin in event rows.
- Prosty bell: „Powiadomienia” with the count, right-aligned with „Pomoc / Zgłoś problem”. They
  share one row when they fit, and wrap to two right-aligned rows when they don't. At A++ on a
  phone the help label is set a size smaller so it stays on one line.
- Page title: `text-wrap: pretty` instead of `balance`; at A++ it reads „Dzień dobry, Panie /
  Zbigniewie!”, not „Dzień / dobry, Panie / Zbigniewie!”.
- No slashed zero anywhere (serif digits, see Type).
- „Mój profil i wygląd” in Prosty: icon and label left-aligned like the tiles.

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (112), `pnpm build`: green.
- `pnpm test:a11y` on the production build: 240 page checks, 0 findings. An earlier run found
  one: muted text on a selected choice was 6.7:1 in Prosty, so the muted ink became `#4a443e`.
- A script for what axe can't see (`wcag.mjs`, kept out of the repo): 18 signed-in
  screens in Prosty·light·A++ at 320 px, Standard·light·A++ at 320 px, and Standard·dark,
  Standard·contrast and Młody at 390 px; 4 of them in Prosty·contrast·A++ at 320 px; plus
  `/start` and `/start/telefon` signed out. It checks sideways scroll,
  words wider than their box (mid-word breaks), target sizes, a 3:1 boundary on every action,
  scroll padding against the bottom nav, clipping with WCAG text spacing applied, and a visible
  ring on the first 12 Tab stops. Result on the production build: no findings. It found and
  this branch fixed: „Porozmawiajmy” and „Wydarzenia” breaking mid-word, the help link and an
  arrow pushing the page sideways at 320 px, two display-settings labels too wide at A++.
- The notifications dialog by keyboard: focus on open, Tab wraps inside, Esc closes, focus back
  on the bell (scripted, passes).
- Screenshots in `before/` and `after/` (390 × 844, full page). Taken with Playwright in Chrome,
  with preset, theme and font forced in the page, so no seeded person's profile was changed.

## Known gaps

- The serif digits come from local system fonts. On a device with none of them (rare: Iowan,
  Charter, Georgia or Cambria cover Apple, Windows and most Linux desktops) digits fall back to
  Atkinson's slashed zero.
- The serif is a system font, so it differs by platform (Iowan on Apple devices, Georgia on
  Windows). Both are fine at these sizes; the spacing was tuned on Iowan.
- `/design-system` and the organization panel (`/organizacja`) follow the tokens but got no
  layout pass. A few org screens still use bordered boxes.
- In Prosty at A++ on a phone, „Pomoc / Zgłoś problem” and the bell take their own line below
  „Wróć”. That costs one line, but both stay big and the text stays visible.
- No screen-reader pass yet (VoiceOver / NVDA): the dialog, the busy states and the skeletons
  were checked by role, name and focus in scripts, not by listening.

## WCAG 2.2 AA check (PROJECT.md §12.5)

| §12.5 row | Status on this branch | How it was checked |
|---|---|---|
| 1.1.1 Text alternatives | kept | Icons stay `aria-hidden` next to text; icon buttons (bell) have a name with the count; axe |
| 1.3.1 Structure | kept | Markup edits changed classes, not levels: h1 → h2 → h3 per screen, landmarks, lists, labels; kickers are text, not headings; axe |
| 1.4.1 Colour not the only signal | kept | Kickers are words (+ icon); statuses are icon + words with a rule; errors icon + words; active nav = bold + bar + `aria-current`; inline links underlined in every theme |
| 1.4.3 / 1.4.11 Contrast | pass | Every token pair measured (table above): text ≥ 4.5:1, ≥ 7:1 in Prosty and contrast; field borders 5.2+; every action has a fill or border ≥ 3:1 (script); hairline rules are decorative only, never a control's only edge |
| 1.4.4 / 1.4.10 Resize and reflow | pass | Script at 320 px with A++ (Prosty and Standard): no sideways scroll, no word wider than its box; headline sizes capped by screen width |
| 1.4.12 Text spacing | pass | Script applies line height 1.5, letters 0.12 em, words 0.16 em, paragraphs 2 em: no clipped text; nav labels may wrap, never clip |
| 2.1.1 Keyboard | kept | Bell dialog fully by keyboard (scripted); no new pointer-only control |
| 2.2.1 Timing | kept | Nothing auto-dismisses; skeletons and spinners have no time limit |
| 2.3.3 Motion | pass | Skeleton pulse and spinners off in Prosty (global rule) and with reduced motion |
| 2.4.1 Skip link | kept | „Przejdź do treści” still the first element |
| 2.4.3 / 2.4.7 Focus | pass | Blue ring 3 px (4 px in contrast) in all three themes; script checks the first 12 Tab stops per screen; dialog moves focus in and back |
| 2.4.11 Focus not obscured | pass | `scroll-padding-bottom` = nav height (script); the dialog is in the top layer, above the nav |
| 2.5.7 Dragging | kept | No drag interactions |
| 2.5.8 Target size | pass | Script and axe: every action ≥ 44 px, ≥ 56 px in Prosty, incl. the bell and „Zamknij” |
| 3.1.1 Language | kept | `lang="pl"` unchanged |
| 3.2.6 Consistent help | pass | „Pomoc / Zgłoś problem” is in the same right-hand group on every screen, always just left of the bell |
| 3.3.1 / 3.3.3 Errors | kept | Error text next to fields unchanged; error boxes keep icon + words |
| 3.3.7 Redundant entry | kept | No form changed |
| 3.3.8 Accessible authentication | kept | Sign-in markup unchanged |
| 4.1.2 Name, role, value | pass | Native `<dialog>` with a name; bell has `aria-expanded`, `aria-controls`, `aria-haspopup`; pending buttons `aria-busy` + disabled |
| 4.1.3 Status messages | kept | Existing live regions unchanged; loaders add one polite status text |

## Slop check

Run with Tomasz's `slop-check` skill, visual dimension, over `app/`, `components/` and `styles/`
(copy is frozen, so out of scope). Before = `origin/main` at `8e8d997`, after = this branch.

| Pass | Before | After |
|---|---|---|
| Inter / Roboto / Space Grotesk | 0 | 0 |
| Purple–indigo gradients | 0 | 0 |
| `rounded-lg/xl/2xl`, 8/12/16 px radius | 0 | 0 |
| `shadow-md/lg/xl`, 0.1 black shadows | 0 | 0 |
| Scroll-in fades | 0 | 0 |
| `min-h-screen` / `100vh` | 0 | 0 |
| 3-/4-column grids | 1 | 1 |
| `rounded-(--radius)` boxes | 43 | 24 |
| `shadow-(--shadow-card)` | 4 | 0 |
| Tinted panels `bg-(--*-soft)` | 21 | 7 |
| `rounded-full` pills | 8 | 7 |

The one 3-column grid is the loading / empty / error showcase on `/design-system`, where it
puts the three states side by side; it does work, so it is not a finding. The remaining
`--*-soft` uses are selected states (chips, view switch, chat bubbles), where the tint says
„this one”. The remaining pills are unread badges and calendar dots.

Judged by eye: one idea (paper, ink, serif headline) on every screen, boldness spent only on
the headlines, no decorative motion. Confirmed visual tells: 0.
