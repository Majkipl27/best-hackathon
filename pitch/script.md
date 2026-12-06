# 7-minute script (PROJECT.md §14)

Spoken lines are in Polish (that is what we say on stage). Stage directions are in English.
Numbers and their sources: `docs/market-and-funding.md`. Slides: `pitch/slides/index.html`.
Which criterion each part scores: `pitch/criteria.md`.

## Roles and setup

- **A — narrator.** Holds the clicker, speaks slides 1–4 and 6–9, plays Pani Halina in the demo
  (speaks into the headset mic).
- **B — demo driver.** Sits at the laptop, drives both Chrome profiles, speaks for Kuba.
- Laptop on the projector, 1920×1080. Two Chrome windows side by side:
  left = profile „Halina” (Prosty, voice mode, A+), right = profile „Kuba” (Młody).
  Slides in a third window (`F11`), switch with `Alt+Tab`.
- 10 minutes before: reset the demo with `pnpm db:seed` (on demo day, Sunday, so the next bingo is
  Wednesday), start `WORKER_FAST=1 pnpm worker` (Kuba's bingo invitation arrives within a minute),
  log in Halina `600 000 001` and Kuba `600 000 002` (code `000000`),
  check the mic in Chrome (`chrome://settings/content/microphone`), volume up, Wi-Fi off if the
  app runs fully local (AI needs network: check it first, else use the fallback below).
- Backup video open in a fourth window, paused at 0:00.

Timing in brackets = when that part should end.

Labels in **bold** are the real strings from `lib/copy/pl.ts` (checked 2026-12-05). Sentences built
by the matching worker are quoted from its no-key template (`lib/matching/scoring.ts`); with the
AI key on, the wording may differ slightly. Re-check after C4, before recording the backup video.

---

## 1. Problem (0:45) — slide 2

**A:**
„Pani Halina ma 78 lat. Mieszka sama w Gliwicach, wnuk jest w Anglii. Zapytana, czy czegoś
potrzebuje, odpowie: «dam sobie radę, nie chcę nikomu przeszkadzać».
A jednak: nie umie zadzwonić do wnuka przez wideo, ciężkie zakupy to wyprawa, a w środę w bibliotece
jest bingo, o którym nie wie.
Ponad co czwarty Polak ma dziś 60 lat lub więcej. Co trzeci senior często czuje się samotny albo
nie umie tego ocenić.
Pomoc istnieje — ale każda zaczyna się od formularza «Czego potrzebujesz?». A tego senior często
nie umie, albo nie chce, nazwać."

## 2. Market (1:30) — slide 3

**A:**
„Miasta i państwo już za to płacą. Warszawa finansuje platformę «Zaloguj i pomagaj», w każdej
gminie działa Korpus Wsparcia Seniorów.
Ale wszystkie te rozwiązania zakładają, że senior sam zadzwoni i powie, czego potrzebuje — i żadne
nie jest zrobione dla oczu i rąk 78-latki. Audyt dostępności warszawskiej platformy z 2025 roku
uznał ją za zgodną tylko częściowo.
My robimy cztery rzeczy inaczej."

*(click → slide 4)*

**A (slide 4, quickly):**
„Interfejs dopasowuje się do wieku. Zamiast formularza — rozmowa. Wolontariusz dostaje jedną dobrą
propozycję, a nie zalew powiadomień. I pomoc, i wydarzenia, dla całego miasta, w jednym miejscu.
Zobaczcie."

## 3. Live demo (4:30) — slide 5, then the app

*(A: `Alt+Tab` to the two Chrome windows. B drives.)*

**Halina (left window):**
1. B shows the home screen in **Prosty**: three big tiles **„Porozmawiajmy”**, **„Wydarzenia”**,
   **„Moje sprawy”**. **A:** „Tak widzi aplikację Pani Halina. Trzy duże kafelki, duże litery,
   wszystko czytane na głos."
2. B taps **„Porozmawiajmy”**. The app asks aloud how to address her.
   **A (into the mic, as Halina):** „Pani Halino."
3. App asks about her day. **A:** „Wnuk jest w Anglii, a ja nie umiem na tym telefonie zrobić
   z nim rozmowy wideo… No i zakupy, woda jest ciężka." (Say „rozmowy wideo”: the card and Kuba's
   first message only use what she said, so this is what makes them about video calls.)
4. The app asks the closing question (it never asks what she needs, only what is hard or put
   off): „Czy jest jeszcze coś, co sprawia Pani trudność albo co odkłada Pani na później? Na
   przykład naprawa w domu, zakupy albo sprawa w urzędzie.”
   **A (as Halina):** „Nie, to wszystko, dziękuję.”
   Without a key the app asks this right after her line (it names a need). With the key the model
   may first ask one follow-up about a missing detail (when, at home or by phone). Halina answers
   it in one line: **„U mnie w domu, kiedy komuś pasuje.”** (no time of day, so Kuba's reason in
   step 6 stays the same). A second follow-up → B taps **„Wystarczy”**, which sends anything still
   in the text box and shows the cards at once.
   The results screen: **„Ktoś z sąsiedztwa może Pani pomóc”**, **„Dzieli nas od tego jedno
   kliknięcie: wystarczy nacisnąć „Opublikuj”.”**, the note **„Asystent stara się dobrze
   zrozumieć, ale może się pomylić. Warto sprawdzić, czy wszystko się zgadza, zanim Pani
   opublikuje.”** and two cards, each quoting what she said
   („Z rozmowy: …”): **„Pomoc w ustawieniu rozmów wideo z wnukiem”** and **„Pomoc z cięższymi
   zakupami”**. Without an API key these are the exact titles (the no-key rules are tested with
   these sentences, `lib/ai/__tests__/demo-script.test.ts`); with a key the AI words its own
   titles (with the old line it wrote „Pomoc z telefonem do wnuka”), so point at the quote. One
   honest card per need: if she mentions only one thing, there is one card. The app reads the
   screen aloud; B doesn't wait for it to finish.
   **A:** „Pani Halina nie wypełniła ani jednego pola. Aplikacja zapytała ją tylko, co ostatnio jest
   trudne, i z tej rozmowy zrobiła gotowe ogłoszenia."
   **A (pointing at the note above the cards):** „I sama mówi, że może się pomylić. Dlatego nic
   nie wychodzi bez kliknięcia Pani Haliny."
5. B taps **„Opublikuj”** on the first card → „Opublikowane! Szukamy pomocnika.”

**Kuba (right window):**
6. B refreshes Kuba's home. Under **„Propozycja dla Ciebie”**: Halina's announcement, „Prośba od:
   Halina”, and in **„Dlaczego Ty?”**: „600 m od Ciebie, znasz temat: telefon i komputer.”
   (checked by EVT on a fresh `pnpm db:reset-demo` and `lib/matching/check-seed.ts`: Kuba ranks
   **first**, 0.79 vs Zuzanna 0.72. The interview card has no time of day, so the reason has no
   „masz wolne przedpołudnia”.)
   **B:** „Kuba nie dostaje stu powiadomień. Dostaje jedno, z powodem: blisko, i już pomagał
   w podobnej sprawie."
7. B taps **„Chętnie pomogę”** → shows the drafted first message → **„Wyślij”**.

**Back to Halina:**
8. Halina sees „Kuba chce pomóc” → B taps **„Tak, zgadzam się”** → chat opens.
   B sends one message as Kuba („Może w czwartek o 17?”), Halina answers with the voice button.
9. No waiting needed: on the conversation screen, under **„Gdy pomoc już się odbędzie”**, tap
   **„Czy pomoc się odbyła?”**. **A:** „Po wizycie oboje potwierdzają, że pomoc się odbyła."
   → **„Tak, odbyła się”** on both sides (Kuba picks **„1 godz.”**). Halina taps **„Dziękuję”**.
10. B opens Kuba's **„Moja historia pomocy”** (`/historia`; also linked from Profil → „Jak chcę
    pomagać”; „Zestawienie do druku” opens the printable statement): the summary now says **Pomoce 2**, the new entry has the **„Podziękowanie”** box,
    under it Pani Stanisława's thank-you from November and the bingo he helped at.
    **B:** „Ta historia to w przyszłości zaświadczenie o wolontariacie — wydawane przez
    fundacje."

**Events:**
11. Halina: **„Wydarzenia”** → „Bingo w bibliotece”, Wednesday 10:00, „400 m od Ciebie” →
    **„Zapisz się”**
    → ticks **„Potrzebuję kogoś do towarzystwa”** → **„Podaj dalej”** (show the share sheet / QR,
    close it).
12. Kuba's window: the invitation that has been waiting since the seed, „Bingo w bibliotece”,
    „Organizuje: Biblioteka Miejska”, **„Dlaczego Ty?”**: „800 m od Ciebie, znasz to miejsce:
    Biblioteka Miejska, masz wolne przedpołudnia, brakuje jeszcze 1 osoby. Przyda się Twoja pomoc.”
    (checked by EVT on a fresh demo seed)
    → **„Zobacz wydarzenie”**.
    **B:** „Kuba pomagał tam w zeszłym tygodniu, więc to jego dostaje zaproszenie."

**Age-adaptive switch (last 20 s of the demo):**
13. B opens the same screen in Kuba's window (**Młody**) next to Halina's (**Prosty**), then on
    Halina's side switches to **high contrast** and **A++**.
    **A:** „Ten sam ekran. Inny wiek — inny wygląd."

*(A: `Alt+Tab` back to slides, slide 6.)*

## 4. Innovation: age-adaptive UI (5:15) — slide 6

**A:**
„To jest nasza główna innowacja: interfejs, który dopasowuje się do wieku. Trzy wersje — Młody,
Standard i Prosty — plus trzy motywy i trzy rozmiary liter. W wersji Prostej kontrast spełnia
najwyższy poziom WCAG, AAA.
Domyślną wersję ustawia flaga w PostHogu, więc miasto może przetestować A/B, która wersja lepiej
działa dla seniorów. Wyników jeszcze nie mamy — infrastruktura jest gotowa.
A wolontariusze: maksymalnie jedna propozycja dziennie, zawsze z powodem, nigdy ta sama dwa razy."

## 5. Safety and privacy (5:45) — slide 7

**A:**
„Co, jeśli senior w rozmowie powie coś poważnego? Rozmowa z AI kończy się od razu. Senior widzi
stały, napisany przez nas ekran: czy chce, żeby zadzwonił ktoś z fundacji, która się tym zajmuje,
i listę sprawdzonych numerów pomocowych — nigdy wygenerowanych przez AI. Wolontariusze nigdy nie
widzą takich spraw.
Przeciw oszustom: numer telefonu dopiero po zgodzie obu stron, adres dopiero po akceptacji.
W MVP używamy API Claude'a na warunkach komercyjnych: rozmowy nie służą do trenowania modeli
i są automatycznie usuwane po 30 dniach; my sami nie zapisujemy fragmentów kryzysowych. Docelowo
model w UE albo lokalny u miasta."

## 6. Funding and growth (6:15) — slide 8

**A:**
„Użytkownicy nigdy nie płacą. Klientem jest miasto i ośrodek pomocy społecznej — pieniądze na to
zadanie już płyną, Korpus Wsparcia Seniorów pokrywa do 80 procent kosztów gminy.
Start: pilotaż z Gliwickiego Budżetu Obywatelskiego albo grant z fundacją. Koszt AI to około
30 groszy za rozmowę — to nasz szacunek, zmierzymy go w pilotażu.
Fundacje i biblioteki przyprowadzają wolontariuszy i seniorów, a dostają narzędzie i raporty do
swoich grantów. Dalej: zaświadczenia o wolontariacie, weryfikacja przez login.gov.pl i kolejne
miasta."

## 7. Theme fit and close (6:35) — slide 9, then 10

**A:**
„Nie marnuj — podaj dalej. Czas wolontariuszy się nie marnuje, bo trafia tam, gdzie jest potrzebny.
Seniorzy podają dalej swoją wiedzę — Pan Józef, emerytowany elektryk, poprowadzi warsztaty. A każde
wydarzenie można jednym przyciskiem podać dalej.
Senior nie musi wiedzieć, o co poprosić. Wystarczy, że porozmawia z aplikacją — a ona znajdzie mu
sąsiada, który chętnie pomoże. Dziękujemy."

*(slide 10 with the repo link stays on during questions)*

Buffer: ~25 s. The closing question is two sentences read aloud; with Halina's „Nie, to wszystko,
dziękuję.” and A's extra line about the note it costs about 15 s, taken from the old 40 s buffer.
A follow-up from the model costs another ~10 s. If running late, cut in this order: shorten
slide 6 to its first two sentences (≈ 15 s), skip step 13 of the demo (show contrast/A++ only,
≈ 10 s), then in step 10 skip opening Kuba's history and say B's line over the chat screen
(≈ 10 s).

---

## When something breaks

| Problem | What we do |
|---|---|
| Speech recognition doesn't hear Halina | B types the same sentence into the text box: „Zawsze można też pisać." |
| AI takes > 8 s | The app falls back to category tiles: B taps „Telefon i komputer”. **A:** „Gdy AI nie odpowiada, senior nigdy nie czeka — dostaje kafelki." |
| Kuba has no suggestion | B opens **„Ogłoszenia”** in the bottom menu: Halina's announcement is on top. |
| Anything worse | A: „Pokażemy nagranie z dzisiejszego ranka." → backup video, A narrates the same lines over it. |

## Likely jury questions

- **„Skąd wolontariusze?”** Fundacje, uczelnie i organizacje studenckie; historia pomocy (przyszłe
  zaświadczenia) jako motywacja; pomoc przez telefon poszerza grupę; aktywni seniorzy też pomagają.
- **„A seniorzy bez smartfona?”** Świadome ograniczenie MVP. Wersja Prosta i tryb głosowy obniżają
  próg. Docelowo: linia telefoniczna i zgłoszenie przez rodzinę lub koordynatora.
- **„Jak chronicie przed oszustami?”** Weryfikacja numeru, numer i adres dopiero po akceptacji,
  wskazówki przed spotkaniem czytane na głos, zgłoś/zablokuj wszędzie. Docelowo login.gov.pl dla
  wszystkich i odznaka „Zweryfikowany”.
- **„Co jeśli AI zaproponuje coś głupiego?”** Max 2–3 propozycje, każdą można zmienić, pod każdą
  cytat, skąd się wzięła, nad nimi uwaga, że asystent może się pomylić, i nic nie wychodzi bez
  kliknięcia seniora.
- **„Ile to kosztuje miasto?”** AI około 30 groszy za rozmowę (szacunek), serwer niewielki; reszta to
  wdrożenie i wsparcie organizacji. Liczby z pilotażu.
- **„Dlaczego nie formularz?”** Bo formularz «Czego potrzebujesz?» zostaje pusty. Aplikacja pyta tylko,
  co ostatnio sprawia trudność albo co senior odkłada na później. Rozmowa o zwykłym dniu wydobywa potrzeby, których senior sam by nie wpisał.
- **„Co z danymi?”** Only the fixed sentence from section 5. Never „dane nie opuszczają UE”.
