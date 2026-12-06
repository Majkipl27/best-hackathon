# „Klarowny” — public-service clarity

Branch `ui-refresh/klarowny`. Presentation only: no screen, element, text, route or flow was added
or removed — except the two additions Tomasz allowed (addendum 2): **loaders** and the
**notifications bell**. New strings exist only for the bell (`pl.nav.bell*`).

## The idea

A city service for seniors should look like a good public service: a white page, near-black text,
**one** strong action colour and nothing that competes with it. Content is a list of full-width
rows split by thin dividers instead of a stack of rounded boxes; corners are almost square (4 px),
nothing casts a shadow. The boldness is spent in two places only — the solid primary button
(one per screen part) and bold, left-aligned headings — and a thick yellow-and-black focus ring
that you cannot miss. The contrast theme is the reference: black on white, solid black buttons,
2–3 px black lines, no tints.

## Inspiration (principles, not looks)

- **GOV.UK design system:** one green-for-go button per page, everything else a link or an
  outlined button; inset text with a thick left rule instead of coloured boxes; the yellow focus
  state that works on any background; summary lists as rows with dividers.
- **NHS App:** big plain tappable rows with a chevron; calm type, no decoration.
- **mObywatel / gov.pl at their best:** white space, a single blue for actions, plain wording
  given room (we kept every text as it is).

## Tokens

All in `styles/tokens.css`. Semantic `--color-*` tokens per theme; the short names the
components use (`--bg`, `--primary-base`, `--warm` …) and the shadcn slots are mapped onto them.
Every text pair is ≥ 7:1 (AAA) in every theme, so Prosty needs no colours of its own.

### Colour

| Token | Light | Dark | Contrast | Used for |
|---|---|---|---|---|
| `--color-page` / `--color-surface` | `#ffffff` | `#121212` | `#ffffff` | page, rows (flat: same as page) |
| `--color-surface-quiet` | `#f3f2f1` | `#232323` | `#ffffff` | inset panels, tags, hover rows |
| `--color-text` | `#0b0c0c` (19.6) | `#f3f2f1` (16.8) | `#000000` (21) | all text |
| `--color-text-secondary` | `#484949` (9.0) | `#c8c8c8` (11.2) | `#000000` | hints (= text in Prosty) |
| `--color-action-primary` | `#1a46a8` (8.5) | `#a8c7fa` (10.9) | `#000000` | **the one action colour**: primary buttons, links, active tab |
| `--color-on-action` | `#ffffff` (8.5) | `#0b0c0c` (11.4) | `#ffffff` | text on the action colour |
| `--color-action-tint` | `#e8eef9` | `#1c2a42` | `#ffffff` | selected choice, „my” chat message |
| `--color-strong` | `#0b0c0c` | `#f3f2f1` | `#000000` | former „warm” accent: badges, inset rules |
| `--color-line` | `#b1b4b6` | `#4a4a4a` | `#000000` | row dividers (decorative) |
| `--color-line-strong` | `#0b0c0c` | `#c8c8c8` | `#000000` | inputs, outlined buttons (1.4.11) |
| `--color-danger` | `#8a1f11` (9.2) | `#ff9b8a` (9.2) | `#000000` | errors, 112 |
| `--color-success` | `#005a30` (8.4) | `#7fd1a1` (10.3) | `#000000` | done, thanks |
| `--color-focus` + `--color-focus-outer` | `#ffdd00` + `#0b0c0c` | `#ffdd00` + `#0b0c0c` | `#ffdd00` + `#000000` | focus ring: yellow inside, black outside |

Category colours are gone: every category tag is the same quiet tag (icon + name); categories
were never told apart by colour alone anyway (1.4.1).

### Type (Atkinson Hyperlegible Next, digits included)

Root size = preset base × font switch (A / A+ / A++ = ×1 / ×1.25 / ×1.5).

| | Młody | Standard | Prosty |
|---|---|---|---|
| base (`1rem` at A) | 16 px | 17 px | 20 px |
| line height | 1.45 | 1.5 | 1.55 |
| `text-xl` (h3) | 1 rem + 0.25 rem ÷ font scale | same | same |
| `text-2xl` (h2) | 1 rem + 0.5 rem ÷ font scale | same | same |
| `text-3xl` (h1) | min(1 rem + 1 rem ÷ font scale, 9.75 vw) | same | same |

Headings grow less than body text when the font switch goes up, so at A++ an h1 is 1.67× the body,
not 2×. Headings wrap with `text-wrap: pretty` (no one-word last line). On home the part of the
greeting after the comma is one inline block, so at Prosty A++ on a phone it reads „Dzień dobry, /
Panie Zbigniewie!” instead of leaving „Panie” alone; the 9.75 vw cap is what lets that second line
fit at 390 px. Home-tile titles are capped at 8.5 vw so „Porozmawiajmy” fits one line on a phone.
Nothing is hyphenated; long words wrap whole. Digits stay Atkinson's, **with its slashed zero**:
it tells 0 from O for low-vision readers (phone numbers, the OTP code, times, distances), so it is
never substituted or switched off. Numbers are tabular (`tnum` keeps the slash). An earlier commit
on this branch swapped digits for a system sans; that was reverted after Tomasz's correction.

### Spacing, shape, depth

| Token | Value |
|---|---|
| `--gap` (increment) | 1 rem Standard, 0.75 rem Młody, 1.25 rem Prosty |
| `--tap` | 44 px (56 px Prosty) |
| `--radius` / `--radius-button` | 4 px everywhere (also Młody) |
| `--line` / `--line-strong` | 1 px / 2 px; contrast theme 2 px / 3 px |
| `--focus-width` | 3 px yellow + 3 px black; contrast 4 + 4 |
| shadow | none anywhere |

## Components

- **Button vs link (addendum 3):** every action looks pressable — primary = solid action colour,
  secondary = 2 px outline, ghost (third level: „Przeczytane”, „Nie tym razem”, „Przeczytaj na
  głos”, „Zamknij”) = 1 px outline in the strong line colour (≥ 3:1; 2 px in contrast), all with
  hover / pressed / focus / disabled / pending states and ≥ `--tap`. The `link` variant is for
  navigation only: action colour + underline (back, help, „Wszystkie wydarzenia”); actions that
  used it became ghost, navigation that used ghost became link. Titles that go somewhere (events,
  announcements, suggestions, notifications) are underlined links in the action colour; rows that
  go somewhere carry a trailing chevron. `<summary>` toggles look like outlined buttons with a
  turning triangle. One solid button per block. Pair: `extra/buttons-before.png` →
  `extra/buttons-after.png`.
- **Card → row:** a block is a full-width row with a divider under it. A block with a
  background becomes an **inset panel** (tint + 6 px left rule) — used for the one thing that
  must stand out (warm sentence on the support screen, meeting tips, sign-up box).
- **Home tiles (Prosty):** the main one solid in the action colour, the others outlined; icon,
  title, hint, chevron; title moves under the icon instead of breaking words.
- **Bottom nav:** white with a 2 px top line, active tab = 4 px bar on top + bold label in the
  action colour; labels never wrap or hyphenate (sized to fit five tabs at 320 px).
- **Page header (`HeaderBar`):** the same on every screen — „Wróć”, then „Pomoc / Zgłoś problem”
  at the left, the bell last, pushed to the top-right content edge. In Prosty and at A++ on a
  phone the three stack as full-width, left-aligned rows: „Wróć”, help on one line (the lifebuoy
  icon drops on phones to make room), then „Powiadomienia N”.
- **Tags:** square status tags (tint + bold text; problem/off outlined); category tags quiet grey
  (plain icon + name in the contrast theme so they never look like a status).
- **Fields and choices:** 2 px near-black borders, 4 px corners; selected choice = action tint +
  thicker action border + check; focus = yellow + black ring.
- **Focus:** one rule for everything — yellow ring with a black ring around it; text links turn
  yellow with black text (like a highlighter).

## Notifications bell (addendum 2B)

`components/notifications-bell.tsx`, placed by `HeaderBar` in every screen header, always
after „Pomoc / Zgłoś problem”, in the top-right corner (3.2.6). The unread count is a number in a black tag
(not colour); the accessible name is the visible text „Powiadomienia, 3 nowe” (the word is
visible in Prosty and on wide screens, screen-reader-only on Standard/Młody phones);
`aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`. It opens a native `<dialog>` with
`showModal()`: a bottom sheet on phones (`extra/bell-sheet-390.png`), a panel under the bell on
wide screens (`extra/bell-panel-1280.png`). Top layer, so never under the bottom nav (2.4.11);
Tab stays inside; focus goes to the heading „Nowe dla Ciebie” on open and back to the bell on
close (Esc or „Zamknij”). Inside: the existing list unchanged in function — links, „Przeczytane”,
„Oznacz wszystkie jako przeczytane”, „Wszystko przeczytane.”, plus an empty state „Nie masz nowych
powiadomień.”. The badge on „Start” in the bottom nav stays. Checked: axe on the open dialog (390
light, 390 Prosty contrast A++, 1280 dark) 0 violations; smallest target 47 px (84 px Prosty A++).

## Loading (addendum 2A)

- `LoadingState` (`components/states.tsx`) draws a skeleton shaped like the coming screen —
  `rows` (list rows with tag/title/text lines and dividers), `detail`, `form` — only after
  300 ms, inside `role="status" aria-busy="true"` with one polite text (`pl.states.loading`).
  `inline` keeps a visible line + icon for waits the person started (AI thinking, drafting).
  Every existing call site picks its shape; `loading.tsx` added to `app/(main)` (rows) and the
  four `[id]` detail routes (detail). Example: `extra/loading-skeleton-390.png`.
- Shimmer only where motion is welcome; Prosty and `prefers-reduced-motion` get static blocks
  (the global no-motion rules), the contrast theme gets dashed black outlines (no grey).
- `Button pending`: disabled (no double submit), `aria-busy`, a spinner icon next to the unchanged
  label, static in Prosty. Wired to every sending action: publish, „Chętnie pomogę” (send intro),
  chat „Wyślij”, accept / decline, share phone and cancel (inline confirmations), event sign-up /
  cancel / helper / undo, confirm, „Dziękuję”, problem report, report / block, proposals,
  profile, volunteer settings, onboarding steps, notifications „Przeczytane” / „Oznacz
  wszystkie”, org panel actions.

## Changes per screen

- **Home:** the main action comes first; „Nowe dla Ciebie” is no longer a box on home — it opens
  from the bell. The senior block is a plain section, not a mint box. Events as rows,
  „Wszystkie wydarzenia” after the list. In Prosty, „Mój profil i wygląd” is left-aligned
  (icon + label) like the tiles above it.
- **/ogloszenia:** suggestions and nearby announcements as rows; „Dlaczego Ty?” is inset text
  with a grey left rule instead of a mint panel; one solid button + a text „Nie tym razem” per
  suggestion; nearby „Chętnie pomogę” no longer full width (still full width in Prosty on a phone).
- **/ogloszenia/[id], /rozmowy, /rozmowy/[id]:** rows, quiet tags; meeting tips as an inset panel;
  chat bubbles square with a 2 px border, mine on the action tint.
- **/wydarzenia, /wydarzenia/[id], calendar:** no torn-off-calendar box: a plain date column
  (weekday, day, month); in a narrow row with big text the date becomes one line above the title.
  Title is an underlined link in the action colour. Sign-up box is the inset panel; „Zapisz się”
  is the primary button (was the second accent).
- **/rozmowa, /rozmowa/wsparcie:** warm sentence as inset panel; „Zadzwoń 112” stays the danger
  button; helplines as rows.
- **/potwierdz/[id]:** „Dziękuję” is the primary button; panels as insets.
- **/historia:** stats and entries as rows; the thank-you as a success inset.
- **/profil, /profil/wyglad:** link rows with chevrons and single dividers; „Mów” next to the name
  field is outlined.
- **/start:** unchanged order; primary „Potrzebuję pomocy”, outlined „Chcę pomagać”.
- **Org panel, /pomoc, /zestawienie, /design-system:** the same rules (rows, insets, tokens); the
  contrast table on `/design-system` checks the focus ring's visible edge (`--focus-edge`).

## WCAG 2.2 AA check (PROJECT.md §12.5)

Run on the production build of this branch. „Script” = a throw-away Playwright check over 144
page loads (12 screens × senior and volunteer × Standard light / dark / contrast, Prosty light A++,
Prosty dark, Młody), on top of `pnpm test:a11y` (axe, 240 checks incl. AAA contrast, targets,
focus ring) and the 288-load reflow run.

| §12.5 row | Status | How |
|---|---|---|
| 1.1.1 Text alternatives | ✅ unchanged | no images added; icons stay `aria-hidden` next to text; the bell's name is its text |
| 1.3.1 Structure | ✅ | script: exactly one h1, no skipped heading level, `<main>` present on every page; dialog has `aria-labelledby`; lists stay lists |
| 1.4.1 Colour not the only signal | ✅ | script: every inline link underlined (fixed: announcement / suggestion titles); categories icon + name, statuses icon + text, selected tab bar + bold, selected choice check icon + thicker border, errors icon + text, unread count as a number |
| 1.4.3 / 1.4.11 Contrast | ✅ | tokens ≥ 7:1 text in every theme; script: every button, input, select, textarea, summary, choice and switch has a fill or border ≥ 3:1 against its background; hairline `--color-line` only on dividers; focus ring edge ≥ 3:1 (`/design-system` table) |
| 1.4.4 / 1.4.10 Resize and reflow | ✅ | 288 loads: 3 presets × A/A+/A++ × light/contrast at 320 px (= 200 % zoom of 640 px) + A++ at 1280 px — no horizontal scroll (fixed: the bell's word at Prosty A++ on /pomoc) |
| 1.4.12 Text spacing | ✅ | script injects 1.5 line height, 0.12 em letters, 0.16 em words, 2 em paragraphs: no horizontal scroll, no clipped text; no fixed heights on text containers |
| 2.1.1 Keyboard | ✅ | dialog opens with Enter, Esc closes; script tabs 40 stops per page; test:a11y focus check |
| 2.2.1 Timing | ✅ unchanged | nothing auto-dismisses; loaders wait for data, no time limits |
| 2.3.3 Motion | ✅ | only colour transitions, skeleton shimmer and spinner; all off in Prosty and with reduced motion |
| 2.4.1 Skip link | ✅ | script: first Tab lands on „Przejdź do treści” on every page |
| 2.4.3 / 2.4.7 Focus | ✅ | yellow + black ring on every focusable element in all 3 themes (test:a11y: 0 missing); dialog moves focus to its heading and back to the bell |
| 2.4.11 Focus not obscured | ✅ | `scroll-padding-bottom: var(--bottom-nav-h)` kept; script: no focused element fully under the bottom nav in 40 Tab stops per page; dialog is in the top layer |
| 2.5.7 Dragging | ✅ unchanged | no drag interactions |
| 2.5.8 Target size | ✅ | test:a11y target check (44 / 56 px) 0 findings; dialog smallest target 47 px |
| 3.1.1 Language | ✅ unchanged | `lang="pl"` |
| 3.2.6 Consistent help | ✅ | script: „Pomoc / Zgłoś problem” in the header row, bell always after it, on every page |
| 3.3.1 / 3.3.3 Errors | ✅ unchanged | error text next to the field, icon + text; error panel 5 px border |
| 3.3.7 Redundant entry | ✅ unchanged | no form changed |
| 3.3.8 Accessible authentication | ✅ unchanged | OTP field untouched |
| 4.1.2 Name, role, value | ✅ | native `<button>`, `<dialog>`, `<details>`; bell `aria-expanded` / `aria-controls`; pending buttons `aria-busy` |
| 4.1.3 Status messages | ✅ | loaders `role="status"` with one polite text; existing `aria-live` messages kept; „Wszystko przeczytane.” still announced in the dialog |

Not done here: a real screen-reader pass (VoiceOver / NVDA) — that is UI part 4's job.

## Slop check (visual)

Mechanical passes from Tomasz's `slop-check` skill over `app/`, `components/`, `styles/`;
before = `main` at `8e8d997`, after = this branch.

| Pass | Before | After | Reading |
|---|---|---|---|
| `Inter\|Roboto\|Space Grotesk` (raw) | 23 | 23 | all hits are `Interval` / `Interview`; the only face is Atkinson Hyperlegible Next |
| purple / indigo gradients | 0 | 0 | |
| `rounded-lg/xl/2xl`, 8–16 px radius | 0 | 0 | |
| `shadow-md/lg/xl`, `rgba(0,0,0,.1)` | 0 | 0 | plus `shadow-(--shadow-card)`: 4 → 0, no shadows at all |
| `whileInView`, fade-ins | 0 | 0 | motion only for state (pending spinner, skeleton) |
| `min-h-screen`, `100vh` | 0 | 0 | |
| 3/4-column grids | 1 | 1 | `/design-system` shows loading / empty / error side by side: three real peers |
| one radius everywhere: `rounded-(--radius)` | 43 | 21 | now only on controls (buttons, inputs, tags, sheets); content has no radius |
| boxed cards `rounded + border-2` | 37 | 0 | replaced by rows with dividers |
| thick left rules | 0 | 8 | one per screen at most, on the one block that must stand out (support sentence, meeting tips, sign-up box, thank-you) — doing work; removed from the repeated „Dlaczego Ty?” and empty states |

Judgment pass: one idea everywhere (public-service clarity), boldness spent on the primary
button and headings, everything left-aligned, no emoji, no decorative motion, hierarchy in tiers
(one solid button, outlined second, thin-outlined third). **Confirmed visual tells: 0** —
reads as made by a person. Copy dimension out of scope (texts frozen); the five new strings are
plain: „Powiadomienia”, „nowe / nowych”, „brak nowych”, „Zamknij”, „Nie masz nowych powiadomień.”

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` green.
- `pnpm test:a11y` on a production build: **240 page checks, 0 findings** (axe WCAG 2.2 AA, AAA
  contrast in Prosty and contrast, tap targets ≥ `--tap`, visible focus everywhere; all 6
  variants incl. Prosty dark and Prosty contrast A++).
- Reflow: 288 page loads (3 presets × A/A+/A++ × light/contrast at 320 px, A++ at 1280 px) — no
  horizontal scroll.
- Screenshots: `before/` and `after/`, 38 each, same names, 390 × 844, full page, 1×.
  Presets/themes forced by rewriting the `/api/me` response in Playwright, so no seeded person's
  profile was changed. `extra/`: the buttons pair (before → after), the bell as phone sheet and
  wide panel, a loading skeleton.
- WCAG script (144 loads, see above): 1.3.1, 1.4.1, 1.4.11, 1.4.12, 2.4.1, 2.4.11, 3.2.6 all OK.
- axe on the open notifications dialog in 3 variants: 0 violations.

## Known gaps

- Category colour is gone on purpose; if colour coding is wanted back, only the `--cat-*` tokens
  need values again.
- At Prosty (and A++) on a phone the header is three rows (back, help, bell), which pushes the
  h1 about 150 px down. Same order on every screen; on Standard / Młody phones all three fit one
  row. „Wszystkie wydarzenia →” wraps to two lines at Prosty A++ on a phone (the arrow stays
  with „wydarzenia”).
- Buttons with long labels at A++ wrap to two centred lines; left-aligned button text would be
  more GOV.UK but changes every button.
- Org panel and `/zestawienie` got the generic rules but no per-screen polish pass.
