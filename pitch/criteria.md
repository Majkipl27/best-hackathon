# Slides and script → judging criteria (PROJECT.md §15)

100 points in total. Each row says where in the 7 minutes we earn the points and what the jury
must see or hear. Slide numbers refer to `pitch/slides/index.html`, script parts to
`pitch/script.md`.

| Criterion | Pts | Where | What the jury must see / hear | Risk if missed |
|---|---|---|---|---|
| Fit with the theme | 10 | Slide 9 + script part 7; demo step 11 („Podaj dalej”) | The theme said out loud: volunteers' time not wasted, „Seniorzy uczą” (Pan Józef's workshop, real event in the seed), „Podaj dalej” share/QR | Theme only implied → say the words „Nie marnuj — podaj dalej” |
| Main function (connecting people fast) | 10 | Slide 5 + demo steps 1–10 | Interview → one tap „Opublikuj” → Kuba's single suggestion with a reason → „Chętnie pomogę” → accept → chat, in under 3 minutes | Demo glitch → fallbacks in the script, backup video |
| Technology | 10 | Demo (voice in/out live), slide 6 (PostHog flag), slide 11 (appendix, for questions) | Voice mode working live, AI interview with structured output, history-based matching reason, worker batching, encryption, feature flags | Nobody asks → mention voice + structured output during demo step 2–4 |
| UI design system | 10 | Slides use the app's tokens and font; demo step 13; `/design-system` page if time | Same font (Atkinson Hyperlegible Next) and colours on slides and in the app; 3 presets × 3 themes × 3 sizes | Slides look different from the app → they don't: same tokens from §12.3 |
| UX | 15 | Demo steps 1–5 and 11; slide 4 point 2 | Conversation instead of a form, ≤ 3 taps, plain language, nothing published without the senior's tap, evidence quote under each card; hallway test mentioned if done | Too fast → let the jury read the two cards for 2 seconds |
| Accessibility | 5 | Demo step 13; slide 6 | Prosty, voice mode, high contrast, A++, big targets; WCAG 2.2 AA, AAA contrast in Prosty | Skipped for time → step 13 is the one to keep if cutting |
| Innovation | 15 | Slides 4 and 6, script part 4 | Age-adaptive UI ready for A/B tests (no results claimed), AI that discovers needs the senior wouldn't name, quiet personal suggestions, help + events + proposals in one city platform | Saying „A/B tests show…” → never claim results |
| Growth & sales potential | 15 | Slides 3 and 8, script parts 2 and 6 | Money already flows (Warsaw's city-funded platform, Korpus Wsparcia Seniorów up to 80 %), pilot via budżet obywatelski/grant, ~30 gr per conversation (*estimate*), foundations as partners, certificates / login.gov.pl / other cities next | Unsourced numbers → every number is in `docs/market-and-funding.md` with its source |
| Presentation | 10 | Whole script | Fixed roles (A narrates and is Halina, B drives and is Kuba), 7:00 with 40 s buffer, two rehearsals with a stopwatch, one clear sentence at the start and the end | Over time → cut list at the end of script part 7 |

**Hard gate:** the app must work live. The demo is 4 of the 7 minutes; the backup video exists only
to rescue a broken network, not to replace the live demo.

## Before the pitch

- [ ] Re-check every helpline number and its hours (`db/seed-data/README.md`, two marked „re-check”).
- [ ] Re-check the Korpus Wsparcia Seniorów figures (`docs/market-and-funding.md`, marked).
- [ ] Replace button labels in the script with the real ones from `lib/copy/pl.ts`.
- [ ] Repo public, secrets check done, link on slide 10 works.
- [ ] Two rehearsals with a stopwatch; note the times here.
