# Market and funding story (pitch source)

Expands PROJECT.md §1–§3 for slides 1, 2 and 7. Every number on a slide must come from this file
and carry its source. Numbers marked *estimate* are ours and must be said as estimates.

## 1. The problem in numbers

| Claim for the slide | Number | Source | Note |
|---|---|---|---|
| Over a quarter of Poles are 60+ | 26.6 % in 2024 (17.2 % in 2005) | Minister for Senior Policy report „Sytuacja osób starszych w Polsce w 2024 r.”, as quoted by CBOS | Say „ponad co czwarty Polak ma 60 lat lub więcej”. |
| Gliwice has ~44,000 residents past working age | 44,013 (Census 2021) | NSP 2021, via polskawliczbach.pl | Post-working age = 60+ women / 65+ men. City population ~169,000. Say „około 44 tysięcy”. |
| About a third of seniors often feel lonely | ~36 % „often or very often”, or can't say | MANKO „Badanie potrzeb społecznych seniorów 2025” (1,756 respondents, Oct–Nov 2025), via press | Includes „can't say”: phrase it as „co trzeci senior często czuje się samotny albo nie umie tego ocenić”. Don't round it up. |
| Seniors living alone | „over 55 %” (PCK 2025) | Polish Red Cross press release, Jan 2025, via press | Weak sourcing (second-hand); use only if asked, never on a slide. |

What we do **not** claim: how many seniors „don't ask for help”. That is our hypothesis from the
personas and from the way existing services work (the senior must call and name the need). Say it
as an observation, not a statistic.

## 2. Market: who already does this and what is missing

| Service | Who runs / pays | What it does | Gap |
|---|---|---|---|
| „Zaloguj i pomagaj – Warszawa dla seniora” | Funded by the City of Warsaw, run with an NGO, district OPS centres recruit seniors; 4th edition 2024–2026 | Web platform matching volunteers with seniors; volunteers trained in first aid | One city, standard form-based UI; an OPS worker in the loop; its own March 2025 WCAG audit found it only „partly compliant”; no events |
| Korpus Wsparcia Seniorów (government programme) | Ministry of Family; state covers up to 80 % of a municipality's cost; 2025 budget 65 mln zł for all municipalities (**re-check before saying it**: the gov.pl page is titled „145 mln zł na wsparcie seniorów”, probably several programmes together); 2026 edition runs 1.01–31.12.2026 | Municipalities organise help for seniors (incl. a helpline that passes requests to the local OPS) | The senior has to call and say what they need; no matching with neighbours; no app |
| Mali Bracia Ubogich („Obecność”), telefony zaufania | NGOs | Companionship, phone support | Volunteer-coordinator heavy, no self-service matching |
| Facebook groups, Nextdoor, naPomoc | Nobody / ads | Ad-hoc help posts | Not built for seniors; posts get lost; no trust layer |
| Fixly, Oferia, care agencies | Paid by the senior | Paid services | Money; overkill for small favours |
| City websites, library notice boards | City, libraries | Event listings | Seniors don't find them; no sign-up; no companion |

**The sentence for slide 2:** cities and the state already pay for helping seniors (Warsaw's
platform, Korpus Wsparcia Seniorów in every municipality), but every one of these services
expects the senior to know what to ask for, and none of them is built for a 78-year-old's eyes
and hands.

**Our 4-point angle** (PROJECT.md §2): age-adaptive UI · a conversation instead of a form ·
quiet, personal suggestions for volunteers · help + events + proposals for the whole city.

## 3. Funding: users never pay

1. **Customer: the city and its social-help centre (OPS).** Money already flows to exactly this
   task: Korpus Wsparcia Seniorów co-finances up to 80 % of a municipality's senior-support cost.
   Path in Gliwice:
   - **Pilot:** Gliwicki Budżet Obywatelski (8 mln zł reserved in the 2025 edition) or a grant
     with a partner foundation, 6 months, one or two districts.
   - **Upkeep:** a line in the OPS/city budget, co-financed through Korpus Wsparcia Seniorów.
   - **Sales requirement we already meet:** public bodies must meet WCAG 2.1 AA (2019 act on
     digital accessibility). We build to WCAG 2.2 AA, AAA contrast in Prosty.
2. **Partners: foundations, libraries, senior clubs.** They bring volunteers and seniors and
   create events; in return they get a coordination tool and activity reports for their own
   grant applications. Onboarded in person (incl. which crisis topics they handle and a data
   processing agreement).
3. **Future (after legal consultation):** volunteering certificates issued by foundations from the
   confirmed history; identity verification for everyone via login.gov.pl (mObywatel, profil
   zaufany, e-dowód, bank) with a „Zweryfikowany” badge; warm hand-off of seniors in difficult
   situations to partner foundations.
4. **Growth:** the same app for other cities, licensed per city. Onboarding a city = its districts,
   its OPS number, its organizations. Nothing in the code is Gliwice-specific except seed data.

### Running cost (*estimate*, to be measured in the pilot)

Assumptions: one interview = ~7 model calls on Claude Sonnet 5.5 (6 short questions + the summary),
~3,000 input and ~500 output tokens per call on average. List price $2 / $10 per million tokens
(input / output); prompt caching would lower it further.

- One interview ≈ 21,000 × $2/M + 3,500 × $10/M ≈ **$0.08 (about 30 groszy)**.
- Short calls (custom announcement, suggestion sentence, first message) run on Claude Haiku 5.5 at
  $0.10 / $0.50 per million tokens: well under 1 grosz each.
- Example: 1,000 active seniors × 2 interviews a month ≈ **$160 (~600 zł) a month** for AI, plus a
  small server. Say: „koszt AI to około 30 groszy za rozmowę — szacunek, zmierzymy go w pilotażu”.

## 4. What we say about data and AI (fixed wording, PROJECT.md §14)

„W MVP używamy API Claude'a na warunkach komercyjnych: rozmowy nie służą do trenowania modeli i są
automatycznie usuwane po 30 dniach; my sami nie zapisujemy fragmentów kryzysowych. Docelowo model
w UE albo lokalny u miasta.” Never say „dane nie opuszczają UE” or „nic nie jest przechowywane”.

## Sources (checked 2026-12-05)

- CBOS, report quoting „Sytuacja osób starszych w Polsce w 2024 r.”: https://www.cbos.pl/PL/publikacje/raporty/open_file.php?id=7125
- GUS, „Sytuacja osób starszych w Polsce w 2024 r.”: https://stat.gov.pl/Obszary-Tematyczne/Osoby-Starsze/Osoby-Starsze/Sytuacja-Osob-Starszych-w-Polsce-w-2024-r-,2,7.html
- Gliwice in numbers (NSP 2021): https://www.polskawliczbach.pl/Gliwice
- MANKO report 2025: https://glosseniora.pl/wp-content/uploads/Raport-2025-MANKO-wersja-cyfrowa.pdf
- Zaloguj i pomagaj: https://warszawa19115.pl/-/%E2%80%9Ezaloguj-i-pomagaj-warszawa-dla-seniora- and WCAG audit https://zalogujpomagaj.um.warszawa.pl/frontend/files/WCAG_Audyt_Raport-Zaloguj_i_Pomagaj.pdf
- Korpus Wsparcia Seniorów 2025 budget: https://www.gov.pl/web/rodzina/145-mln-zl-na-wsparcie-seniorow-w-2025-roku ; 2026 edition: https://www.gov.pl/web/dolnoslaski-uw/program-korpus-wsparcia-seniorow-na-2026-rok
- Gliwice budget 2025 (GBO 8 mln zł): https://gliwice.eu/sites/default/files/2025-02/Bud%C5%BCet%20w%20pigu%C5%82ce%20Gliwice%202025.pdf
- Claude API list prices: Anthropic pricing (Sonnet 5.5 $2/$10, Haiku 5.5 $0.10/$0.50 per MTok, as of 2026-11).
