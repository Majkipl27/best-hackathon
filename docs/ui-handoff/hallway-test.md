# Hallway test (M4 / M8) — checklist for humans

Two or three people from other teams, 15 minutes each. One plays **a senior** (Prosty, voice mode,
A++), one **a volunteer** (Młody). We watch and write down; we don't help unless they're stuck for
more than a minute. PROJECT.md §12.6. Checked against `main` on 5 Dec (after C4).

## Before (5 min)

- Laptop with the app from `main` (`pnpm build && pnpm start`), worker running
  (`WORKER_FAST=1 pnpm worker`), two Chrome profiles side by side, headset with a mic.
- **Use throw-away people, not the seeded demo people.** In each profile open `/start`:
  - Senior: **„Potrzebuję pomocy”** → phone: any number `69X XXX XXX` → **„Wyślij kod”** → code
    `000000` → **„Potwierdź”** → age **„65 i więcej”** → „Chcesz prostszy widok?” → **„Wybieram
    ten”** under Prosty → first name **„Test …”** (any name starting with „Test”) → district
    **Ligota Zabrska** → **„Zaczynamy”**.
  - Volunteer: **„Chcę pomagać”**, another number, code `000000`, age „18–34”, Młody, first name
    „Test …”, district **Ligota Zabrska**. Then **Profil → „Jak i kiedy pomagam”**: tick „Telefon i
    komputer” and „Rano”, **„Zapisz ustawienia”**.
  - Same district, and no seeded person lives there, so the volunteer is the closest one.
- Senior: **Profil → „Wygląd i głos”**: font **A++** and **„Tryb głosowy”** on. In Chrome allow the mic for
  `localhost`, and click once in the window (Chrome only reads aloud after a click).

## Tasks (read them aloud, one at a time; don't name the buttons)

Senior:
1. „Opowiedz aplikacji o swoim dniu. Może coś Ci sprawia kłopot?” → expect: **„Porozmawiajmy”**,
   the question about how to address them, speaking (**„Mów”**) or typing, **„Wystarczy”**, cards
   under „Oto co mogę ogłosić” with **„Opublikuj”**. Hint for the tester, if needed: mention the
   phone, so the volunteer's category matches.
2. „Ogłoś to.” → **„Opublikuj”** → „Opublikowane! Szukamy pomocnika.”
3. (after the volunteer offered) „Ktoś chce pomóc. Zgódź się.” → „Nowe dla Ciebie” on the home
   page, or the **„Moje sprawy”** tile → the announcement → **„Tak, zgadzam się”**.
4. „Napisz do niego, że czwartek pasuje.” → the conversation, **„Mów”** next to the text box,
   „Wyślij”.
5. „Zapisz się na bingo i poproś, żeby ktoś z Tobą poszedł.” → **„Wydarzenia”** tile → the bingo →
   switch **„Potrzebuję kogoś do towarzystwa”** → **„Zapisz się”** (either order works; the switch
   stays after signing up).
6. „Pomoc już była. Potwierdź to i podziękuj.” → in the conversation, under „Gdy pomoc już się
   odbędzie”: **„Czy pomoc się odbyła?”** → **„Tak, odbyła się”** → **„Dziękuję”** (words
   optional).

Volunteer:
7. „Sprawdź, czy ktoś w okolicy potrzebuje pomocy.” → home **„Propozycja dla Ciebie”** with
   **„Dlaczego Ty?”**. If it's empty: bottom menu **„Ogłoszenia”** → „W okolicy”.
8. „Zaproponuj pomoc.” → **„Chętnie pomogę”** → change the drafted first message → **„Wyślij”**
   (≤ 2 taps).
9. „Po spotkaniu: potwierdź i zapisz, ile trwało.” → conversation → **„Czy pomoc się odbyła?”** →
   **„Tak, odbyła się”** → **„1 godz.”** → **„Zapisz”** → then **Profil → „Moja historia pomocy”**.
10. (optional) „Ta osoba była niemiła. Zgłoś to.” → in the conversation **„Zgłoś problem”**,
    a sentence, **„Wyślij zgłoszenie”**. Don't press „Zablokuj tę osobę” for real.

## Watch for, without asking

- Did the senior **find the voice button** and trust that nothing is published without their tap?
- Did anything **read aloud** at the wrong time, too fast, or not at all?
- Any text they read twice or asked about („co to znaczy…?”) → copy fix.
- Anything too small to tap, or hidden behind the keyboard on a phone.
- Where the keyboard or screen reader focus went after a button disappeared.
- After: „Co było najtrudniejsze?” and „Czy poleciłbyś to babci / sąsiadce?”.

## After

- Delete the testers' accounts (they compete with the seeded people for suggestions). On the
  presentation laptop `pnpm db:reset-demo` is fine. On the shared dev machine, never reset; delete
  only the testers instead:
  `docker exec -i pomozesz-db-1 psql -U pomozesz -d pomozesz -c "delete from profiles where first_name like 'Test%'"`
  (everything they created goes with them).
- Fill in the form below and paste it back to us; we turn each line into a Request to the screen's
  owner (table „UI screens split” in `STATUS.md`).

## Form to paste back

```text
Hallway test — date, time, laptop / phone
Tester 1: senior | volunteer — preset, theme, font size (e.g. Prosty, light, A++), voice on/off

Task | Done alone? (yes / with a hint / no) | Time | Where they hesitated, what they said
1    |                                      |      |
2    |                                      |      |
3    |                                      |      |
4    |                                      |      |
5    |                                      |      |
6    |                                      |      |
7    |                                      |      |
8    |                                      |      |
9    |                                      |      |
10   |                                      |      |

Voice: found „Mów”? read-aloud at the right moments?
Texts they didn't understand (quote them):
Too small / hidden / focus lost (screen + what happened):
„Co było najtrudniejsze?”:
„Czy poleciłbyś to babci / sąsiadce?”:
Anything that broke (screen, steps, what was on screen):
```
