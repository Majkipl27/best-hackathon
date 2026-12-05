# „Klarowny” — public-service clarity

Branch `ui-refresh/klarowny`. Presentation only: no screen, element, text, route or flow was added
or removed.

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

### Type (Atkinson Hyperlegible Next; digits from the system sans)

Root size = preset base × font switch (A / A+ / A++ = ×1 / ×1.25 / ×1.5).

| | Młody | Standard | Prosty |
|---|---|---|---|
| base (`1rem` at A) | 16 px | 17 px | 20 px |
| line height | 1.45 | 1.5 | 1.55 |
| `text-xl` (h3) | 1 rem + 0.25 rem ÷ font scale | same | same |
| `text-2xl` (h2) | 1 rem + 0.5 rem ÷ font scale | same | same |
| `text-3xl` (h1) | min(1 rem + 1 rem ÷ font scale, 11 vw) | same | same |

Headings grow less than body text when the font switch goes up, so at A++ an h1 is 1.67× the body,
not 2×. Home-tile titles are also capped at 8.5 vw so „Porozmawiajmy” fits one line on a phone.
Nothing is hyphenated; long words wrap whole. Digits 0–9 come from Arial / Helvetica / Segoe UI /
Roboto via a `unicode-range` face („Klarowny Digits”), because Atkinson's slashed zero has no
OpenType alternative (checked: `zero`, `ss01`–`ss04`, `salt`, `cv01`–`cv04`); numbers are tabular.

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

- **Button:** primary = solid action colour; secondary = 2 px outline, no fill; ghost/link =
  underlined text. One solid button per block; „Nie tym razem”, „Mów” next to a field and
  similar are outlined or text buttons.
- **Card → row:** a block is a full-width row with a divider under it. A block with a
  background becomes an **inset panel** (tint + 6 px left rule) — used for the one thing that
  must stand out (warm sentence on the support screen, meeting tips, sign-up box).
- **Home tiles (Prosty):** the main one solid in the action colour, the others outlined; icon,
  title, hint, chevron; title moves under the icon instead of breaking words.
- **Bottom nav:** white with a 2 px top line, active tab = 4 px bar on top + bold label in the
  action colour; labels never wrap or hyphenate (sized to fit five tabs at 320 px).
- **Page header:** „Wróć” and „Pomoc / Zgłoś problem” always on one row; the help link's own
  words wrap right-aligned at A++.
- **Tags:** square status tags (tint + bold text; problem/off outlined); category tags quiet grey
  (plain icon + name in the contrast theme so they never look like a status).
- **Fields and choices:** 2 px near-black borders, 4 px corners; selected choice = action tint +
  thicker action border + check; focus = yellow + black ring.
- **Focus:** one rule for everything — yellow ring with a black ring around it; text links turn
  yellow with black text (like a highlighter).

## Changes per screen

- **Home:** the main action comes first; „Nowe dla Ciebie” moved after it. The senior block is a
  plain section, not a mint box. Events as rows, „Wszystkie wydarzenia” after the list.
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

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` green.
- `pnpm test:a11y` on a production build: **240 page checks, 0 findings** (axe WCAG 2.2 AA, AAA
  contrast in Prosty and contrast, tap targets ≥ `--tap`, visible focus everywhere; all 6
  variants incl. Prosty dark and Prosty contrast A++).
- Reflow: 288 page loads (3 presets × A/A+/A++ × light/contrast at 320 px, A++ at 1280 px) — no
  horizontal scroll.
- Screenshots: `before/` and `after/`, 38 each, same names, 390 × 844, full page, 1×.
  Presets/themes forced by rewriting the `/api/me` response in Playwright, so no seeded person's
  profile was changed.

## Known gaps

- Category colour is gone on purpose; if colour coding is wanted back, only the `--cat-*` tokens
  need values again.
- At Prosty A++ on a phone „Pomoc / Zgłoś problem” takes 2–3 lines next to „Wróć” (kept on one
  row as asked; the icon hides there).
- Buttons with long labels at A++ wrap to two centred lines; left-aligned button text would be
  more GOV.UK but changes every button.
- The system-digit face depends on Arial / Helvetica / Segoe UI / Roboto being installed (true on
  macOS, Windows, Android, most Linux); without them digits fall back to Atkinson's.
- Org panel and `/zestawienie` got the generic rules but no per-screen polish pass.
