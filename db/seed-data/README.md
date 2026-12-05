# Seed data (owned by Pitch & data)

Demo data for Gliwice, following PROJECT.md §4 (personas), §7 (tables) and §21 (enums).
Run `python3 db/seed-data/check.py` after any edit: it checks ids, foreign keys, enums, timestamps
and the facts the live demo relies on.

## Format

- One file per table, named after the §7 table. Each file is a JSON array of rows.
- Keys are the §7 column names in camelCase (`first_name` → `firstName`, `is_24_7` → `is247`).
- Ids are fixed UUIDs, so the stubs (`lib/<area>/fixtures.ts`) and the seed agree. The first digit
  shows the table: `1…` profiles, `2…` organizations, `3…` events, `4…` announcements,
  `5…` connections, `6…` messages, `7…` thanks, `8…` event proposals, `9…` support resources.
  The last two digits of a profile id match the persona number below.
- `help_categories` uses integer ids 1–12 (`serial`), referenced by `categoryId` and `categories`.
- Timestamps are ISO 8601 with offset (`+01:00`, Warsaw winter time).
- `embedding` columns are not in the seed: compute them with `lib/ai/embed.ts`. This needs a
  real API call, so a human runs it (see STATUS.md requests).

Insert order (foreign keys): `help_categories` → `profiles` → `volunteer_settings` → `organizations`
→ `org_members` → `event_proposals` (without `eventId`) → `events` → set `event_proposals.eventId`
→ `announcements` → `event_signups` → `connections` → `messages` → `confirmations` → `thanks`
→ `support_resources`.

### Fields that are not plain §7 columns

| Field | What the runner does with it |
|---|---|
| `profiles.phone` | Raw demo number (`+48500100NNN`, never sent an SMS; code `000000`). Store `phone_hash = HMAC(phone)` and create the auth user with the same id. |
| `profiles.geo`, `events.geo` | `{ lat, lng }`. Profiles: already a fuzzed point. **`events.geo` is not in §7 yet**: it is needed for „bingo w bibliotece, 400 m od Pani” (see Requests in STATUS.md). Drop it if the request is refused. |
| `organizations.workingHours` | `{ mon…sun: "HH:MM-HH:MM" \| null }`. |
| `organizations.onboardedBy` | `null` (in-person onboarding by our team, no user row). |
| `reference/districts.json` | Not a table. Gliwice's 21 districts (osiedla) with approximate centre points, for the onboarding district picker and for placing a live sign-up. The runner reads only top-level files. |

Event `category` and proposal `category` are free text: `gry`, `spotkania`, `warsztaty`,
`technologia`, `ruch`, `kultura`.

## Dates

Everything is anchored to **demo day, Sunday 2026-12-06**. Past events and finished helps fall in the
two weeks before it, upcoming events in the two weeks after it, and bingo is every Wednesday.
If the seed is used on a later date, shift every timestamp by whole weeks so weekdays stay right
(`weeks = floor((today - 2026-12-06) / 7)`).

## People (personas from §4)

| # | Name | Role | District | Notes |
|---|---|---|---|---|
| 01 | Halina, 78 | senior | Zatorze | Prosty, voice mode. `addressForm` is `null` because the interview asks it live. No announcements and no sign-up for the next bingo: she creates both live. Played bingo on 25.11 and 2.12. |
| 02 | Zbigniew, 84 | senior | Śródmieście | Cane. Open: doctor companion. Companion for the Christmas meeting (matched with Igor). |
| 03 | Krystyna, 71 | senior | Sikornik | Widow. Open: walk (Teresa offered). Proposal: reading club (new). |
| 04 | Józef, 66 | senior who helps | Sośnica | Retired electrician. Proposal → event „Seniorzy uczą: domowe naprawy”. |
| 05 | Teresa, 68 | senior who helps | Kopernika | Offered to walk with Krystyna. |
| 06–12 | Stanisława, Władysław, Irena, Henryk, Danuta, Jadwiga, Ryszard | seniors | various | Open announcements and finished helps. |
| 21 | Kuba, 21 | volunteer | Zatorze | Phone help; **~600 m from Halina**; helped Stanisława with video calls (21.11, thanks); helper at bingo 2.12. |
| 22 | Oksana, 34 | volunteer | Śródmieście | Offices and forms, doctor visits. |
| 23–34 | Zuzanna, Paweł, Agnieszka, Bartek, Natalia, Krzysztof, Ewa, Dawid, Joanna, Łukasz, Magda, Igor | volunteers | various | Each with categories, availability and frequency. |
| 41 | Ania | admin, Fundacja Razem Gliwice | Śródmieście | Creates events, reviews proposals. |
| 42 | Beata | admin, Biblioteka Miejska | Zatorze | Bingo every Wednesday. |

Organizations, venues and street addresses are made up for the demo.

## Facts the demo relies on (check.py enforces them)

- Kuba ↔ Halina: about 600 m. Library (bingo) ↔ Halina: about 400 m.
- Kuba has a finished phone help → reason „pomagałeś już z telefonem”.
- Kuba helped at bingo on 2.12 → event invitation „pomagałeś tam w zeszłym tygodniu”.
  The next bingo (9.12) needs 2 helpers and has 1 (Zuzanna).
- **No open announcement is in Kuba's categories** (telefon, rozmowa przez telefon, towarzystwo),
  so the suggestion job does not use up his quota before Halina publishes.
- Kuba's `suggestFrequency` is `few_weekly`, so on demo day he can get both Halina's announcement
  and the bingo invitation (with `daily` the second one would be blocked).
- Organizations' `supportTopics`: Fundacja covers samotność, socjalne, oszustwo, demencja (24 h);
  the library only samotność (48 h). Kryzys, przemoc and zdrowie have no partner organization, so
  those topics show the „Nie chcesz czekać?” list only (the `{ noOrg: true }` path).

## Support resources (checked 2026-12-05)

Never generated by the AI. Re-check every number and its hours on the day of the demo (§17 q5).

| Topic | Name | Number | Hours | Checked against |
|---|---|---|---|---|
| all | Numer alarmowy | 112 | 24/7 | — |
| kryzys | Centrum Wsparcia dla Osób Dorosłych w Kryzysie Psychicznym | 800 70 2222 | 24/7 | gov.pl/web/zdrowie (gdzie uzyskać pomoc psychologiczną) |
| kryzys, samotność | Telefon zaufania dla dorosłych w kryzysie emocjonalnym | 116 123 | 24/7 | gov.pl/web/cyfryzacja campaign 2025–26. An older INFOR article says 14:00–22:00: **re-check**. |
| samotność | Telefon Zaufania dla Osób Starszych (mali bracia Ubogich) | 22 635 09 54 | Mon, Wed, Thu 17:00–20:00 | NFZ „telefony wsparcia” list, PKDP list. Some press says Mon–Fri: **re-check**. |
| przemoc, oszustwo | Telefon Pomocy dla Osób Starszych (Fundacja Projekt Starsi) | 537 375 505 | Mon & Wed 16:00–20:00, Tue & Thu 10:00–14:00 | warszawa19115.pl, cik.lublin.eu |
| przemoc | Niebieska Linia | 800 120 002 | 24/7 | NFZ list, KCPU 2026 competition notice |
| demencja | Helpline (Rzecznik Praw Pacjenta + Alzheimer Polska) | 800 201 801 | Mon–Fri 10:00–21:00, Sat 10:00–16:00 | gov.pl/web/rpp/helpline, municipal notices |
| zdrowie | Telefoniczna Informacja Pacjenta (NFZ) | 800 190 590 | 24/7 | nfz.gov.pl, gov.pl/web/rpp |
| socjalne | Ośrodek Pomocy Społecznej w Gliwicach (Gliwice's MOPS) | 32 335 96 00 | Mon 7:30–17:00, Tue–Thu 7:30–15:30, Fri 7:30–14:00 | directory jakiwniosek.pl only; city PDFs also list 32 335 97 14 as „infolinia 7:30–14:00”. **Confirm on ops.gliwice.pl.** |
| oszustwo | Policja (rozłącz się i zadzwoń sam) | 112 | 24/7 | police advice via city pages |

Not included: the Korpus Wsparcia Seniorów line 22 505 11 11 (current hours not found).
