# Hallway test (M4 / M8) — checklist for humans

Two or three people from other teams, 15 minutes each. One plays **a senior** (Prosty, voice mode,
A++), one **a volunteer** (Młody). We watch and write down; we don't help unless they're stuck for
more than a minute. PROJECT.md §12.6.

## Before (5 min)

- Laptop with the app running from `main` (`pnpm build && pnpm start`), worker running
  (`WORKER_FAST=1 pnpm worker`), two Chrome profiles side by side.
- **Use throw-away people, not the seeded demo people**: in each profile go to `/start`, sign up
  with a random number `69X XXX XXX`, code `000000`. Senior: „Potrzebuję pomocy”, age „65 i
  więcej”, choose **Prosty**, name, district. Volunteer: „Chcę pomagać”, age „18–34”, Młody,
  then tick „Telefon i komputer” and a free morning in „Jak chcę pomagać”.
  Put both in the same district, so the volunteer is close.
- Senior's profile: Profil → Wygląd → „A++” and „Tryb głosowy” on. Headset with a mic.
- Afterwards delete the testers' profiles (they compete with the seeded people for suggestions):
  ask the integrator, or `pnpm db:reset-demo` if everyone agrees in `STATUS.md`.

## Tasks (read them aloud, one at a time; don't name the buttons)

Senior:
1. „Opowiedz aplikacji o swoim dniu. Może coś Ci sprawia kłopot?” → expect: „Porozmawiajmy”,
   speaking or typing, „Wystarczy”, a card with „Opublikuj”.
2. „Ogłoś to.” → „Opublikowane! Szukamy pomocnika.”
3. (after the volunteer offered) „Ktoś chce pomóc. Zgódź się.” → „Nowe dla Ciebie” on the home
   page or „Moje sprawy” → „Tak, zgadzam się”.
4. „Napisz do niego, że czwartek pasuje.” → chat, „Mów” next to the box.
5. „Zapisz się na bingo i poproś, żeby ktoś z Tobą poszedł.” → „Wydarzenia” → „Potrzebuję
   kogoś do towarzystwa” → „Zapisz się”.

Volunteer:
6. „Sprawdź, czy ktoś w okolicy potrzebuje pomocy.” → „Propozycja dla Ciebie” with „Dlaczego Ty?”.
7. „Zaproponuj pomoc.” → „Chętnie pomogę” → edit the first message → „Wyślij” (≤ 2 taps).
8. „Po spotkaniu: potwierdź i zapisz, ile trwało.” → „Czy pomoc się odbyła?” → „Tak” → „1 godz.”.

## What to write down (per task)

| | Done alone? (yes / with a hint / no) | Time | Where they hesitated, what they said |
|---|---|---|---|
| 1 | | | |
| … | | | |

Also note, without asking:
- Did the senior **find the voice button** and trust that nothing is published without her tap?
- Did anything **read aloud** at the wrong time, too fast, or not at all?
- Any text they read twice or asked about („co to znaczy…?”) → copy fix.
- Anything too small to tap, or hidden behind the keyboard on a phone.
- After: „Co było najtrudniejsze?” and „Czy poleciłbyś to babci / sąsiadce?”.

## After

Log each finding in `STATUS.md` as a Request to the screen's owner (table „UI screens split”),
with the variant (preset, theme, font size) and the steps.
