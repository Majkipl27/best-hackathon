# Part 3 — Automated accessibility pass (M8)

Read `docs/ui-handoff/README.md` first (context, rules, setup, how to merge). Branch: `ui/p3`.
STATUS tag: `[UI-p3]`.

## Goal

Zero axe findings (WCAG 2.2 AA, `wcag2a/2aa/21a/21aa/22aa`) on every screen, in every theme,
plus AAA contrast (7:1) in Prosty and in the contrast theme, and tap targets ≥ 44 px
(≥ 56 px in Prosty). Spec: `PROJECT.md` §12.5.

## You own

- `styles/tokens.css` (all colours, sizes, focus ring).
- `components/ui/*` (Button, fields, choices, Switch), `components/display/*`,
  `components/category.tsx`, `components/status-badge.tsx`.

Everything else: fix only if it's in UI files owned by nobody else in this handoff (ask in
STATUS first); for other agents' screens write Requests with the exact rule, selector, variant
and a suggested fix.

## Tasks (in order)

1. Run `A11Y_URL=http://localhost:31NN pnpm test:a11y` against your dev server (see the README:
   it signs in as Zbigniew `600 000 003` and Kuba `600 000 002`, writes
   `test-results/a11y.json`, variants Standard light/dark/contrast + Prosty light A++).
   Don't reset the shared DB to run it; it works on the current seed.
2. Triage every finding: UI-owned → fix; other agent's → Request in their STATUS section
   (`- HH:MM — [UI→MATCH] axe <rule> on /rozmowy/[id] (prosty·light·A++): <selector>, fix: …`).
3. Screens the tool doesn't cover: `/pomoc`, `/start`, `/start/telefon`, `/start/wiek`,
   `/start/o-tobie`, `/profil` (when part 1 lands), `/profil/wyglad`, `/design-system`,
   `/organizacja/*` (as Beata `600 000 028`). Run axe on them yourself with
   `@axe-core/playwright` (already a dev dependency) in a scratch script, all 4 variants **and
   Prosty·dark, Prosty·contrast**. For `/start/*` use a throw-away account.
   Optionally write a Request to Foundation to add them to `tools/a11y.ts` (Foundation owns
   `tools/`).
4. Contrast beyond axe: `/design-system` → „Kontrast (liczony na żywo)” table recomputes every
   token pair in the current preset/theme; check all 9 preset × theme combos. Category chips in
   Prosty were just darkened to reach AAA (8.0–13.9): verify on `/ogloszenia` in Prosty light
   **and dark** (Matching measured 5.5–6.5 before, STATUS Matching 21:08).
5. Tap targets: every interactive element ≥ `var(--tap)` in both dimensions (inline text links
   inside sentences are exempt). Check icon-only buttons and the bottom nav.
6. Focus ring visible on every interactive element in all themes (contrast theme uses
   `--focus-width: 4px`).

## Known state

- Previously verified by hand: all 12 category pairs and token pairs pass in 9 combos, targets
  44/47/56 px, no horizontal scroll at 320 px with A++.
- Matching reported no axe findings on its screens (STATUS Matching 21:07).

## Done when

- `pnpm test:a11y` exits 0 (or every remaining finding is a Request to its owner, listed in
  your STATUS line), the extra screens are clean, typecheck/lint/build green, merged to `main`.
