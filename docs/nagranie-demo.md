# Nagranie zapasowego demo

Nagrywacie we dwóch, z komentarzem na żywo. A mówi za Panią Halinę (mikrofon w słuchawkach) i komentuje, B klika. Całość ok. 3:00, tyle co demo w `pitch/script.md` (część 3). Kroki poniżej odpowiadają krokom 1–13 ze scenariusza.

## Przygotowanie (15 minut)

1. **Sieć:** hotspot z telefonu albo pewne Wi-Fi. Rozpoznawanie mowy, głosy Edge i AI działają przez internet.
2. **Dane:** `pnpm demo:prep`. Czyści bazę do stanu demo, sprawdza, czy w `.env` jest `ANTHROPIC_API_KEY` (bez wywołania API), wypisuje numery. Wszyscy są po tym wylogowani.
3. **Aplikacja:** `pnpm build && pnpm start`. **Workera nie uruchamiacie**: propozycję dla Kuby wywołuje `pnpm demo:tick` w przerwie między ujęciami 3 i 4.
4. **Edge, dwa profile obok siebie** (każde okno pół ekranu):
   - lewe: **Halina** `600 000 001`, kod `000000`. Profil → „Wygląd i głos”: **Prosty, A++**, tryb głosowy włączony.
   - prawe: **Kuba** `600 000 002`, kod `000000`. **Młody** (tak jest po resecie).
   - zoom Edge 100% w obu (`Cmd+0`), pasek zakładek ukryty (`Cmd+Shift+B`), żadnych innych kart.
   - mikrofon dozwolony dla localhost w obu profilach (ikona kłódki przy adresie).
5. **macOS:** Nie przeszkadzać włączone (Centrum sterowania → Skupienie), Dock ukryty, rozdzielczość 1920×1080.
6. **Mikrofon:** słuchawki podłączone, wybrane w Ustawieniach → Dźwięk → Wejście. Krótki test w nagraniu próbnym: czy słychać A i czy słychać głos aplikacji.
7. **Nagrywanie:** `Cmd+Shift+5` → „Nagraj cały ekran” → Opcje → Mikrofon: słuchawki. Albo QuickTime → Plik → Nowe nagranie ekranu. Każde ujęcie może być osobnym plikiem, złożycie je w QuickTime (Edycja → Dodaj klip na końcu).

## Ujęcia

| # | Czas | Kliknięcia (B) | Halina mówi (A, do mikrofonu) | Na ekranie | Komentarz (tematy) |
|---|---|---|---|---|---|
| 1 | 0:10 | nic, start Haliny | — | trzy duże kafelki: „Porozmawiajmy”, „Wydarzenia”, „Moje sprawy” | tak widzi aplikację 78-latka; wszystko czytane na głos |
| 2 | 0:50 | „Porozmawiajmy” → „Zaczynamy”; po każdej odpowiedzi „Mów”, mówi, czeka 2,5 s | **„Pani Halino.”** · **„Wnuk jest w Anglii, a ja nie umiem na tym telefonie zrobić z nim rozmowy wideo… No i zakupy, woda jest ciężka.”** · jeśli AI dopyta: **„U mnie w domu, kiedy komuś pasuje.”** · na pytanie zamykające: **„Nie, to wszystko, dziękuję.”** | pytania czytane na głos; „Czy jest jeszcze coś, co sprawia Pani trudność albo co odkłada Pani na później?…”; potem „Ktoś z sąsiedztwa może Pani pomóc”, notka „Asystent stara się dobrze zrozumieć…”, dwie karty z cytatem „Z rozmowy: …” | aplikacja nie pyta „w czym pomóc”, tylko co jest trudne; ani jednego pola do wypełnienia; notka: AI może się pomylić, dlatego nic bez kliknięcia |
| 3 | 0:10 | „Opublikuj” na pierwszej karcie | — | „Opublikowane! Szukamy pomocnika.” | jedno kliknięcie |
| — | cięcie | stop nagrania, w terminalu `pnpm demo:tick` („Gotowe: … propozycja”), start nagrania | | | |
| 4 | 0:20 | okno Kuby: odśwież (`Cmd+R`) → „Chętnie pomogę” → „Wyślij” | — | „Propozycja dla Ciebie”, „Prośba od: Halina”, „Dlaczego Ty?”: „600 m od Ciebie, znasz temat: telefon i komputer.”; gotowa pierwsza wiadomość | jedna propozycja zamiast stu powiadomień; zawsze z powodem |
| 5 | 0:25 | Halina: „Kuba chce pomóc” → „Tak, zgadzam się”; Kuba pisze „Może w czwartek o 17?”; Halina „Mów” | **„Dobrze, w czwartek o siedemnastej.”** → „Wyślij” | rozmowa w obu oknach | numer telefonu dopiero po zgodzie obu stron |
| 6 | 0:25 | „Czy pomoc się odbyła?” → „Tak, odbyła się” po obu stronach (Kuba „1 godz.”) → Halina „Dziękuję” → Kuba: „Moja historia pomocy” | — | „Pomoce 2”, wpis z „Podziękowanie” | historia pomocy = przyszłe zaświadczenie o wolontariacie |
| 7 | 0:25 | Halina: „Wydarzenia” → „Bingo w bibliotece” → „Zapisz się” + „Potrzebuję kogoś do towarzystwa” → „Podaj dalej”, zamknij; Kuba: zaproszenie na bingo → „Zobacz wydarzenie” | — | „400 m od Ciebie”; u Kuby „Dlaczego Ty?”: „800 m od Ciebie, znasz to miejsce: Biblioteka Miejska…” | wydarzenia z całego miasta; zaproszenie, bo Kuba tam już pomagał |
| 8 | 0:15 | ten sam ekran w obu oknach; u Haliny Profil → „Wygląd i głos”: wysoki kontrast | — | Młody obok Prostego, potem kontrast | ten sam ekran, inny wiek, inny wygląd |

Halina w ujęciu 2: po każdym zdaniu czekać. Aplikacja kończy słuchanie 2,5 s po ostatnim słowie albo po „Zakończ mówienie”. Gdy AI dopyta drugi raz, B naciska „Wystarczy”.

## Jeśli coś pójdzie nie tak

- **Miejsca cięcia:** po ujęciu 1, po 3 (tam i tak jest `demo:tick`), po 5, po 6, po 7. Środka rozmowy (ujęcie 2) nie tniecie: źle poszło, to od nowa całe ujęcie 2.
- **Powtórka ujęcia 2 albo 3:** `pnpm demo:prep`, zalogować oboje jeszcze raz (kod `000000`), Halinie ustawić Prosty i A++, nagrać od ujęcia 1. Reset jest potrzebny, bo opublikowane ogłoszenie zostaje w bazie.
- **Powtórka od ujęcia 4 do 8:** bez resetu się nie da (Kuba już się zgłosił). Reset i od początku, albo zostawić nagrane i dograć tylko brakujące ujęcie.
- **Mikrofon nie słyszy:** B wpisuje to samo zdanie w pole i naciska „Wyślij”. Komentarz: zawsze można też pisać.
- **Brak propozycji u Kuby po `demo:tick`:** odśwież jeszcze raz; jeśli dalej nic, „Ogłoszenia” w dolnym pasku Kuby, ogłoszenie Haliny jest na górze.
- **AI odpowiada dłużej niż 8 s:** pojawią się kafelki „Albo od razu: z czym ostatnio jest trudno?”. Lepiej powtórzyć ujęcie 2 niż je pokazywać w nagraniu zapasowym.
