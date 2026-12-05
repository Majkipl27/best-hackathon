# Part 4 — Manual accessibility, states everywhere, demo path (M8)

Read `docs/ui-handoff/README.md` first (context, rules, setup, how to merge). Branch: `ui/p4`.
STATUS tag: `[UI-p4]`.

## Goal

The core loop works with keyboard only and with a screen reader, every screen reflows at
320 px with A++ (and at 200 % browser zoom), every screen has designed loading / empty / error
states, and the demo runs 3 times in a row without a glitch. Spec: `PROJECT.md` §12.5, §0
(demo story), milestone M8.

## You own

- `app/(main)/layout.tsx` (keep the `<Suspense>` around `<BottomNav />`!), `app/(main)/page.tsx`
  (home), `app/(main)/pomoc/`, `app/(main)/start/`, `app/(main)/logowanie/`.
- `components/app-chrome.tsx`, `components/states.tsx`, `components/notifications.tsx`,
  `components/use-notifications.ts`, `components/use-me.ts`.

Other agents' screens: write Requests (what, where, which variant, suggested fix).

## Tasks (in order)

1. **Keyboard-only core loop** in Standard and in Prosty (Prosty has no bottom nav: home tiles,
   „Wróć”, and the „Mój profil i wygląd” button at the bottom of home):
   onboarding of a throw-away senior → home → „Porozmawiajmy” (no AI key: the no-key fallback
   runs) → publish → as a throw-away volunteer: suggestion / „Ogłoszenia w okolicy” →
   „Chętnie pomogę” → chat → `/potwierdz/[id]` → „Dziękuję”; events: sign up + „Potrzebuję
   towarzystwa”. Check: skip link first, visible focus, logical order, nothing unreachable, no
   focus lost to `<body>` after an action (AI fixed theirs after C2; re-check).
2. **Screen reader semantics** (Chromium accessibility tree or NVDA/VoiceOver if available):
   one `h1` per screen, headings in order, landmarks (`main`, `nav` with labels), status
   messages in `role="status"` / `aria-live`, icon-only buttons named, accessible names start
   with the visible text (WCAG 2.5.3). Consider moving focus to the page `h1` on client-side
   route changes (Next.js doesn't); if you do it, do it in `app/(main)/layout.tsx` or a small
   client component, never in other agents' screens.
3. **Reflow**: every screen at 320 px with `pz_prefs=prosty.light.3` and
   `standard.light.3`, plus 1280 px at 400 % zoom: no horizontal scroll, no clipped text. Known:
   home tiles in Prosty A++ at 320 px still break long words („Porozmawiajmy”) — acceptable,
   but improve if cheap (tile title shrinks to `text-lg` there already).
4. **States everywhere**: each screen shows `LoadingState` / `EmptyState` / `ErrorState`
   (`components/states.tsx`) — test with the dev server's network throttled / API blocked
   (Playwright `page.route('**/api/**', r => r.abort())`). Missing state on someone else's
   screen → Request.
5. **Home + notifications** (built just before the handoff, not axe-tested yet): test
   `NotificationsPanel` with a throw-away senior who has notifications. To create some, insert
   rows into `notifications` (`user_id`, `kind`, `payload` jsonb, e.g.
   `{"connectionId": "<id>", "firstName": "Kuba", "title": "Zakupy"}`) for **your throw-away
   user only**, via a small Node script with the `postgres` package and `DATABASE_URL` from
   `.env`. Check links, „Przeczytane”, „Oznacz wszystkie jako przeczytane”, the badge on
   „Start” in the bottom nav, and screen-reader text („, 3 nowe powiadomienia”).
6. **Demo path 3×**: follow `pitch/script.md` click by click (Halina in Prosty + voice, Kuba in
   Młody — use throw-away copies, not the seeded people, unless Pitch agrees). Log every glitch
   with screen, variant and steps; fix yours, Request the rest. Also prepare a short hallway
   test checklist for humans in `docs/ui-handoff/hallway-test.md` (one tester plays a senior in
   Prosty + voice + A++).

## Done when

- Keyboard-only and screen-reader runs of the core loop pass (or each gap is a Request), no
  reflow problems, states on all screens, the demo path passes 3× in a row; typecheck/lint/build
  green, merged to `main`, STATUS line `[UI-p4]` with what you checked and the Requests sent.
