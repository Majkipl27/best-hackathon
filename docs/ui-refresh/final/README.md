# Final design system: one system from the four overnight versions

**Branch:** `ui-refresh/final` (from `ui-refresh/tonalny` 7884cc3) · presentation only. No
screens, texts, routes or flows were added or removed; the only new UI is the loaders and the
bell, both from Tonalny.

## What it is

Lista's colours on Tonalny's type and buttons, with Klarowny's way of laying out content. The
page is a soft grey (`#f2f2f6`). Lists are rows on that page, split by hairlines, with no boxes.
White is kept for things you act in: inputs, home tiles, the notifications sheet and a few inset
panels. One teal (`#0f6e64`) is the only action colour. Dark keeps Tonalny's five surface steps,
re-seeded on the teal. High contrast is Klarowny's: white page, black text and buttons, 2–3 px
black lines and a yellow focus ring inside a black one, plus two role colours, each at least
7:1 on white: links in a very dark teal from the app's own hue, errors in dark red. Success is
black with its icon and text.

Ported by rebuilding in one token set (`styles/tokens.css`), not by pasting branches side by side:
every colour on screen goes through a `--color-*` role, and the four picks share the same roles.

## Where each part comes from

| Part | Source | What was taken | What changed on the way |
|---|---|---|---|
| Colours / palette | **Lista** | page `#f2f2f6`, white surfaces, text `#111114` / `#5c5c66`, separator `#d5d5dc`, teal `#0f6e64` (Prosty `#0a524b`), soft teal `#ddefea`, control grey `#6c6c74`, danger / success / focus | mapped onto Tonalny's roles; the tonal roles (tonal button, accent container) are tones of the same teal |
| Headings and type | **Tonalny** | Atkinson only (slashed zero kept), scale, weights, per-preset sizes, `--heading-damp` | none |
| Content layout | **Klarowny** | full-width rows closed by a hairline, a top hairline on the list, inset panels only for what must stand apart | `Card` decides it: no background class = row, a `bg-…` class = rounded inset panel (no accent bar, see slop check) |
| Buttons | **Tonalny** | filled pill (one per screen), filled-tonal with a ≥ 3:1 edge, outlined, danger, link = navigation only | Lista's colours; links use `--color-link` (very dark teal in contrast) |
| Senior home (Prosty) | **Tonalny** | big filled „Porozmawiajmy” extended action, tonal and plain tiles, Prosty fixes | none |
| Volunteer suggestions | **Klarowny** | rows, „Dlaczego Ty?” as inset text with a rule, action row (filled + outlined „Nie tym razem”) | rule in `--color-outline` (visible on the grey page) |
| Events list | **Klarowny** | plain date column, title as an underlined link (the whole row clicks through it), rows with dividers, „Wszystkie wydarzenia” after the list | arrow glued to the last word (Tonalny's fix) |
| Page header, bell, notifications sheet | **Tonalny** (row order from **Klarowny**) | bell with its count / word, help as a link, native `<dialog>` sheet | top bar is „Wróć”, help left-aligned, bell right, in one row when they fit; no divider lines between notifications in the sheet (16 px of space instead, „Przeczytane” gets its own room) |
| Dark theme | **Tonalny** | surface steps OKLCH L 0.17 / 0.21 / 0.23 / 0.27 / 0.30 | hue moved from terracotta (45) to the teal (185); action colour is Lista's dark teal `#4fd1be` |
| High contrast | **Klarowny** | white, black text and buttons, 2 px lines / 3 px strong, no tints, yellow `#ffdd00` focus with a black ring, yellow highlight on focused links | role colours added: links `#00463f` (very dark teal, the app's hue), errors `#8b0000`; success stays black + icon |
| Loaders | **Tonalny** | skeletons shaped like the content (300 ms delay), `Button pending` | list skeleton is now rows, like the list it stands for |

Dark comparison, same person (Kuba's home, Standard·dark): `after/themes/compare-tonalny-standard-dark-home-kuba.png`
(Tonalny as it was, 7884cc3) next to `after/themes/compare-final-standard-dark-home-kuba.png`.

## Tokens

### Colour roles per theme

Ratios are WCAG contrast ratios, computed from the hex values.

| Role | Light (Młody / Standard) | Prosty light (AAA) | Dark (Prosty dark) | Contrast |
|---|---|---|---|---|
| `--color-surface` (page) | `#f2f2f6` | `#f2f2f6` | `#0c1110` | `#ffffff` |
| `--color-surface-container-low` (inputs, tiles, panels) | `#ffffff` | `#ffffff` | `#141a19` | `#ffffff` |
| `--color-surface-container` (sheet, popovers) | `#ffffff` | `#ffffff` | `#1a1f1e` | `#ffffff` |
| `--color-surface-container-high` (hover, chips) | `#e8e8ed` | `#e8e8ed` | `#222827` | `#ffffff` |
| `--color-surface-container-highest` (skeleton bars) | `#dedee4` | `#dedee4` | `#2b302f` | `#ffffff` |
| `--color-on-surface` | `#111114` (16.9 page, 18.8 white) | same | `#e2eae8` (15.6); Prosty `#f2f6f5` | `#000000` (21) |
| `--color-on-surface-variant` | `#5c5c66` (5.9 page, 6.6 white, 5.4 fill) | = on-surface | `#bcc7c5` (11.0, 7.7 on highest); Prosty = on-surface | `#000000` |
| `--color-action-primary` / on | `#0f6e64` / `#fff` (6.1; 5.5 as text on page) | `#0a524b` / `#fff` (9.1; 8.1 on page) | `#4fd1be` / `#04302a` (7.7; 8.9 on container); Prosty `#6fe0cf` (9.1) | `#000` / `#fff` |
| `--color-action-tonal` / on | `#ddefea` / `#0b3f39` (9.9) | `#ddefea` / `#07302b` (12.0) | `#263a37` / `#d6eeea` (9.9) | `#fff` / `#000` + black edge |
| `--color-container-accent` / on | `#e9f5f1` / `#0b3f39` (10.5) | `#e9f5f1` / `#07302b` (12.8) | `#12403b` / `#c2eee8` (9.2) | `#fff` / `#000` |
| `--color-link` | = action (5.5 page) | = action (8.1) | = action (10.2 page) | `#00463f` (10.8) + underline |
| `--color-outline` (inputs) | `#6c6c74` (4.7 page, 5.2 white) | `#4a4a52` (7.9) | `#8b9593` (6.2); Prosty `#a3adab` (7.3) | `#000` |
| `--color-control-edge` (unfilled controls) | `#6c6c74` (4.7 page, 5.2 white, 4.4 tonal) | `#4a4a52` (7.4 on tonal) | `#7f8987` (5.3 / 4.6 / 3.4 tonal) | `#000` |
| `--color-outline-variant` (row hairlines) | `#d5d5dc` | same | `#3b4443` | `#000` |
| `--color-control-border` (panel / badge edge) | transparent | transparent | transparent | `#000` |
| `--color-danger` / container | `#b42318` (6.6) / `#fde8e6` | `#8e1b12` (9.1; 7.7 on container) | `#f2a89e` (8.6) / `#57221e`; Prosty `#f8c0b8` (8.0) | `#8b0000` (10.0) / `#fff` + icon |
| `--color-success` / container | `#17683a` (6.8) / `#e2f2e7` (5.9) | `#0f5130` (8.1) | `#9fd3a9` (7.0) / `#1c3e24` | `#000` (21) / `#fff` + icon and text |
| `--color-focus` (+ outer ring) | `#1d4ed8` 3 px (6.0 page) | `#1e3a8a` (9.3) | `#93c5fd` (10.6) | `#ffdd00` 4 px inside `#000` (15.4 on its ring) |

Category chips: one quiet fill for all categories (`--cat-bg` = container-high, text
on-surface); the icon and the name carry the meaning (§12.3).

### Type, spacing, shape, lines — per preset

| | Młody | Standard | Prosty |
|---|---|---|---|
| Base size (× 1 / 1.25 / 1.5 for A / A+ / A++) | 16 px | 17 px | 20 px |
| Line height | 1.5 | 1.55 | 1.6 |
| `--heading-damp` (A / A+ / A++) | 1 / 0.88 / 0.76 | 1 / 0.88 / 0.76 | 0.9 / 0.8 / 0.68 |
| Scale (rem) | sm 0.875 · base 1 · lg 1.125 · xl 1.25×(½ + d/2) · 2xl 1.5×d · 3xl 1.875×d | same | same |
| Gap | 12 px | 16 px | 20 px |
| Tap target | 44 px | 44 px | 56 px |
| Icon | 24 px | 24 px | 28 px |
| Row padding (`Card` row) | 20 px top and bottom, 16 px at A++ | same | same |
| Radius | panels 16 · inset panels 12 · inputs 10 · tiles and the sheet 20 · buttons 22 · chips 1 em | same | inset panels 10, rest the same |
| Lines | hairline 1 px, strong 2 px | same | same |
| Contrast theme lines | 2 px / 3 px | same | same |
| Bottom nav | yes, `--bottom-nav-h` = its real height | yes | none |
| Motion | colour transitions, skeleton pulse | same | none |

Faces: Atkinson Hyperlegible Next for everything, digits included; `tabular-nums` only aligns
widths, the slashed zero stays. Depth: no shadows; layers differ by tone (dark) or by white on
grey (light).

## Changes per screen (against Tonalny)

- **Lists everywhere** (ogłoszenia, suggestions, chats, history, events, calendar day, support
  and /pomoc resources, FAQ, profile links, org contacts / reports / proposals / events,
  proposal list): rows with a hairline, no card boxes. Announcement and event titles are
  underlined links in the link colour; chat rows stay whole-row links with a trailing chevron.
- **Inset panels** (support „you are not alone”, scam warning, emergency card, published
  announcement, „Dziękuję”, sign-up, meeting tips, empty and error states): rounded white or
  tinted surface, black edge in contrast.
- **Chats:** the „waiting for you” row lost its coloured edge; the badge text and the sort order
  carry it. The helper's intro in the offer is a quote with a rule, like „Dlaczego Ty?”.
- **FAQ on /pomoc:** rows that open, with a chevron that turns (state by shape).
- **Page header:** „Wróć”, „Pomoc / Zgłoś problem” left-aligned at the content edge, the bell on
  the right, in this order everywhere (Tab order = visual order). One row when the three fit;
  otherwise „Wróć” takes the first row (a container query on the header, ~30 rem) and help + bell
  share the second; if those two don't fit either (Standard A++, Prosty) the bell drops to its
  own row, still on the right. At 390 px: Standard / Młody home = one row, pages with „Wróć” = two
  rows; Prosty A++ = help alone on one line. The help link's icon gap and padding are em-based
  and tight, so it fits on one line at 390 px in Prosty A++; it wraps only when it can't fit at
  all (320 px at A++, or with user text spacing, WCAG 1.4.12).
- **Notifications bell (fix after E2E):** following a link in the panel used to leave the modal
  `<dialog>` open on the previous page, which Next keeps mounted but hidden, so the new page was
  inert (nothing clickable, Tab went nowhere). The dialog now closes when a link inside is
  followed (focus is left to the new page), on every route change, when the page is hidden or
  unmounted, and on a tap on the backdrop; Esc and „Zamknij” still close it and return focus to
  the bell. Regression check: `checks/bell-navigation.ts` (open the bell, follow a link by click
  and by Enter, then the new page's main control must be focusable and hit-testable, Tab must move,
  no dialog open; backdrop closes it). Mark-read is intercepted, so seeded people's notifications
  stay unread. It fails on the old bell code and passes now.
- **Sending labels restored:** the buttons that had a „…ing” label keep it next to the spinner:
  „Wysyłam prośbę…” (support call-back), „Wysyłam…” (chat, offer), „Publikuję…”, „Zapisuję…”
  (sign-in step).
- **`/design-system`:** swatch and contrast tables include `--color-link`; the focus pair is
  measured against what the ring is seen on (`--color-focus-ground`: the page, or its own black
  ring in contrast).

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors), `pnpm test` (112), `pnpm build`: green.
- axe, local copy of `tools/a11y.ts` that sets `<html data-*>` after load so the variant is
  really applied (every screen × Standard light / dark / contrast, Prosty light A++ / dark /
  contrast A++; AAA in Prosty and contrast): **0 findings in 240 page checks**.
- Screenshots in `after/` (390×844, full page, 1×): senior Zbigniew (Prosty·light·A++) and
  volunteer Kuba (Standard·light·A), variant forced on `<html>` because their seeded profiles
  stay untouched; the interview screens with a throw-away senior. **Theme set** (home,
  /wydarzenia, /ogloszenia in Młody·light, Standard·dark, Standard·contrast, Prosty·contrast·A++)
  uses throw-away users whose profile was set with `PATCH /api/me`, so the app applies the theme
  itself; the script read `<html data-*>` back on each shot to confirm it. A throw-away volunteer
  has no suggestions yet, so its home shows the empty state. Plus `buttons-suggestion.png` and
  `buttons-notifications.png` (the sheet open).

## WCAG 2.2 AA check (PROJECT.md §12.5, row by row)

Manual checks ran as a Playwright script over 13 screens × 6 variants plus the extra widths
(143 page loads) on this branch.

| Criterion | Status | How it was checked |
|---|---|---|
| 1.1.1 Text alternatives | ✔ | axe; icon-only controls keep a name (bell: name from content) |
| 1.3.1 Structure | ✔ | script: one h1, no skipped heading level, every screen × variant; rows kept their list markup (`ul` / `li`, `article`) |
| 1.4.1 Colour not the only signal | ✔ | links underlined, errors and success with an icon and text, statuses icon + text, categories icon + name, selected choice check + edge, active nav pill + bold, FAQ chevron turns |
| 1.4.3 Contrast | ✔ | table above; axe `color-contrast` + `color-contrast-enhanced` (AAA in Prosty and contrast) |
| 1.4.11 Non-text contrast | ✔ | script: every button, input, select and choice has a fill or edge ≥ 3:1 against what's behind it, 0 below 3:1 in 6 variants; row hairlines are decorative (the text and its spacing carry the grouping) |
| 1.4.4 / 1.4.10 Resize and reflow | ✔ | script: no horizontal scroll at 320 px (Prosty A++, Standard A++) and at 640 px with A++ on all 13 screens |
| 1.4.12 Text spacing | ✔ | script: 1.5 / 0.12 em / 0.16 em / 2 em injected, no overflow at 390 px in Standard A and Prosty A++ (fixed here: the help link's `nowrap`) |
| 2.1.1 Keyboard | ✔ | bell dialog by keyboard only (open, Tab loop, Esc); FAQ rows are native `<details>` |
| 2.2.1 Timing | ✔ | nothing auto-dismisses |
| 2.3.3 Motion | ✔ | script with a delayed request: skeleton visible, 0 animated elements in Prosty and with reduced motion |
| 2.4.1 Skip link | ✔ | script: first Tab lands on „Przejdź do treści” |
| 2.4.3 / 2.4.7 Focus | ✔ | one ring in every theme: 3 px blue (light / dark), 4 px yellow inside black in contrast; focused text links in contrast turn yellow with black text |
| 2.4.11 Focus not obscured | ✔ | script: 40 Tab stops on 4 screens × Standard A / A++ / Młody A+, nothing under the bottom nav |
| 2.5.7 Dragging | ✔ | none |
| 2.5.8 Target size | ✔ | axe target check (≥ 44 / 56 px); row links keep `min-h-(--tap)` |
| 3.1.1 Language | ✔ | `lang="pl"` unchanged |
| 3.2.6 Consistent help | ✔ | script: „Pomoc / Zgłoś problem” then „Powiadomienia” in the header, same order and place on every screen × variant; positions measured at 320 / 390 / 640 / 1024 px × Młody, Standard A / A++, Prosty A / A++ |
| 3.3.1 / 3.3.3 Errors | ✔ | error text + icon next to the field, unchanged |
| 3.3.7 / 3.3.8 | ✔ | sign-in flow untouched |
| 4.1.2 Name, role, value | ✔ | native `<button>`, `<dialog>`, `<details>`; `aria-expanded`, `aria-controls`, `aria-busy` |
| 4.1.3 Status messages | ✔ | loaders `role="status"`, existing status messages kept |

## Slop check (visual, `app/ components/ styles/`)

| Pass | Tonalny (7884cc3) | final | Reading |
|---|---|---|---|
| `Inter\|Roboto\|Space Grotesk` | 23 lines | 23 lines | all `setInterval` / `Interview…` identifiers; Atkinson only |
| purple / indigo gradients | 0 | 0 | — |
| `rounded-lg\|xl\|2xl`, `radius: 8/12/16px` | 1 | 1 | the `--radius: 16px` token itself; radius by role: panels 16 (21 uses), inputs 10 (7), inset panels 12 (5), buttons 22 (5), chips 1 em (3), tiles / sheet 20 (2) |
| `shadow-md\|lg\|xl`, `rgba(0,0,0,.1)` | 0 | 0 | no shadows |
| `whileInView\|animate-fade\|data-aos\|.reveal` | 0 | 0 | motion only for state (skeleton, pending spinner, FAQ chevron) |
| `min-h-screen\|100vh` | 1 | 1 | the skip link's off-screen position |
| `grid-cols-3/4` | 1 | 1 | `/design-system` loading / empty / error trio |
| accent bar on a rounded card | 0 | 0 | Klarowny's 6 px left bar on inset panels was dropped for that reason |
| `p-4 / p-5` boxes | 18 | 18 | the remaining panels; lists no longer use them (37 hairline rows instead) |
| distinct hex in `tokens.css` | 62 | 55 | all behind `--color-*` roles |

Judgment pass: one idea (rows on a grey page, one teal action) applied everywhere; the bold
spend is the one filled action per screen and „Porozmawiajmy” on the senior home. No emoji
markers, no centred layouts, no gradients, no illustrations. **Remaining tell: 1.** List rows
all share the same 20 px rhythm whatever they hold (an event, a chat, a FAQ question). Verdict:
reads as made by a person.

## Known gaps

1. **`pnpm test:a11y` on `main` doesn't apply its variants for signed-in people** (the saved
   profile wins over the `pz_prefs` cookie since 071eee2). The 0 above is from a local copy that
   sets `<html data-*>` after load; `tools/` is Foundation's. Fix for `main`: `PATCH /api/me` for
   a throw-away user in the tool, or the same `<html>` override.
2. Bottom-nav labels at **A++** in Standard / Młody still break inside „Ogłoszenia” and
   „Wydarzenia” at 390 px.
3. Pending buttons announce through `aria-busy` and the disabled state; some screen readers say
   nothing until the result's status message.
4. The bell's dialog is modal on wide screens too.
5. `/design-system` still shows most tokens through the old alias names (`--bg`, `--primary-base`…).
6. Organization panel and printable history got the shared changes (tokens, rows, buttons) but
   no screen-specific pass.
7. In the dev screenshots the Next.js dev badge („N”) sits at the bottom left; the bottom nav
   appears mid-page because full-page shots keep it fixed to the first viewport.
