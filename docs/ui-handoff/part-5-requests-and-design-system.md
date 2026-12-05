# Part 5 — Requests to UI, `/design-system`, shared voice components

Read `docs/ui-handoff/README.md` first (context, rules, setup, how to merge). Branch: `ui/p5`.
STATUS tag: `[UI-p5]`.

## Goal

Other agents are never blocked on UI: their Requests to UI in `STATUS.md` get answered fast.
`/design-system` shows every shared component as it is today. Voice input/output looks and
behaves the same on every screen.

## You own

- `app/design-system/` (page, `design-system.tsx`, `tokens-section.tsx`, layout).
- `components/voice.tsx`, `components/preset-preview.tsx`, `components/analytics-bootstrap.tsx`,
  `lib/analytics/`, `lib/brand.ts`.
- The **Requests to UI** inbox in `STATUS.md`. If a Request touches a file owned by another UI
  part (see the table in the README and the part files), hand it to that part by writing a note
  in the UI section (`[UI-p5→UI-p3] …`), or do it yourself if that part hasn't started.

## Tasks (in order)

1. **Inbox.** `grep -n "\[UI\]" STATUS.md` (and `[UI]` combined tags like `[UI][EVT]`). For
   each Request not marked `✅`: do it, then edit that line to start with
   `✅ done by UI-p5 HH:MM —`. Already done before the handoff (don't redo): tokens/analytics
   global (FND), C2 `/pomoc`, C3 notifications + nav badge, Prosty AAA category chips,
   `SpeakButton` passes extra props, org-side `support_contact_reminder` copy, home links
   (AI 20:55, Matching 20:33, Events 20:55), `app/(shell)` removed.
   Still open when the handoff was written: Events 21:45 „Panel organizacji” link on `profil/`
   → **part 1 does it** (profile screen). Re-check the inbox after every task.
2. **Report/block in chat is missing.** `/pomoc` tells people to report from the chat, and
   `PROJECT.md` R5 says „report/block everywhere”, but `components/matching/` has no
   report/block UI yet. A Request to Matching is in STATUS (UI 22:10); follow up and, if Matching
   wants, offer a shared `ReportDialog` in `components/` (UI-owned, uses `report()` / `block()`
   from `lib/api/account.ts`; contract: `{ targetId, reason, connectionId?, eventId? }`).
3. **`/design-system`** — add what was built after M1: `NotificationsPanel` (static preview with
   fixture notifications; the real one fetches, so render a preview variant or a list built from
   `pl.notifications[kind](params)`), `BottomNav` preview with a badge, `HomeTile` (3 tones),
   `PresetPreview` (Standard vs Prosty), `MicButton`, `PageHeader help={false}`. Keep the live
   contrast table working (it reads CSS variables via `useCssTokens`).
4. **Voice consistency.** Three agents built their own „Mów” buttons:
   `components/interview/field-mic.tsx` (AI), `components/matching/mic-button.tsx` (Matching),
   `components/events/voice-text-field.tsx` (Events). The shared ones are `MicButton({ onText })`
   and `SpeakButton` in `components/voice.tsx` (on `useSpeechInput` from `lib/voice`, owned by
   AI). Compare behaviour (hidden when unsupported, error messages from `pl.voice`, live
   transcript, `aria-pressed`) and make the shared one cover every case; then offer it via a
   Request — don't edit their folders.
5. **Analytics sanity check**: with no PostHog key `track()` is a no-op; read the code paths and
   confirm the typed events in `lib/analytics/index.ts` are actually called somewhere
   (`grep -rn "track(\"" app components`). Missing calls in other agents' screens → Requests.
   Never add `identify`, session recording or autocapture.

## Done when

- No open Request to UI older than 30 minutes; `/design-system` shows every shared component in
  all presets/themes; voice proposal sent; typecheck/lint/build green, merged to `main`, STATUS
  line `[UI-p5]`.
