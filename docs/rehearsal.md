# Rehearsal run sheet

One page for demo day. Spoken lines and slide texts: [pitch/script.md](../pitch/script.md). Roles: **A** narrates and is Pani Halina on the headset mic, **B** drives the laptop and speaks for Kuba.

## 30 minutes before

1. **Reset the data on the presentation laptop only:** `pnpm db:reset-demo`. On Sunday the next bingo is Wednesday, which the script expects.
2. **App and worker**, two terminals: `pnpm build && pnpm start`, then `WORKER_FAST=1 pnpm worker`. The fast worker runs every job every 30 s; without it Kuba's suggestion takes up to 15 min.
3. **AI key:** `ANTHROPIC_API_KEY` in `.env` means the real model asks the questions and words the cards. Run `pnpm ai:check-key` once. Without a key the app runs on fallbacks: fixed questions („Jak wygląda Pani zwykły dzień?”) and the tested card titles „Pomoc w ustawieniu rozmów wideo z wnukiem” / „Pomoc z cięższymi zakupami”. Both versions work on stage; with the key, point at the quote under the card, the title may differ.
4. **Microsoft Edge, two profiles side by side** (Edge → profile icon → „Dodaj profil” / „Add profile”):
   - left **Halina**: `http://localhost:3000/start` → `600 000 001`, code `000000`. Seed gives her Prosty, A+ and voice mode on.
   - right **Kuba**: `600 000 002`, code `000000`. Młody, bottom bar.
   - Tabs: Halina on Start; Kuba on Start. Slides in a third window (`pitch/slides/index.html`, full screen). Backup video in a fourth, paused at 0:00.
5. **Headset mic:** plug it in before Edge starts, choose it in System Settings → Sound → Input. Volume up, the app reads questions aloud.
6. **Microphone allowed for localhost in both profiles:** `edge://settings/content/microphone`, or the lock icon left of the address.
7. **Mic test that sends nothing:** Halina → „Porozmawiajmy” → „Mów”, say a sentence with a pause in the middle. Listening ends 2.5 s after the last word, or on „Zakończ mówienie”. The words land in the box; leave without „Wyślij”, then `pnpm db:reset-demo` again if anything was published.
8. **Network:** recognition, Edge's natural voices and the AI all need it. If the venue Wi-Fi is weak, use a phone hotspot.

## The 7 minutes

| Ends at | Who | Screen | What happens |
|---|---|---|---|
| 0:45 | A | slide 2 | Problem: Pani Halina, 78, Gliwice. |
| 1:30 | A | slides 3–4 | Market, four differences. `Alt+Tab` to Edge. |
| 1:45 | A | Halina: Start | Three big tiles in Prosty. |
| 2:35 | A as Halina, B clicks | Halina: „Porozmawiajmy” | App asks how to address her. Halina: **„Pani Halino.”** Next question about her day. Halina: **„Wnuk jest w Anglii, a ja nie umiem na tym telefonie zrobić z nim rozmowy wideo… No i zakupy, woda jest ciężka.”** With the key, 1–2 follow-ups (when, should someone come). Halina, for any of them: **„Najlepiej w czwartek po południu, u mnie w domu.”** Then „Czy jest jeszcze coś, w czym przydałaby się Pani pomoc…?”. Halina: **„Nie, to wszystko, dziękuję.”** Two cards under „Oto co mogę ogłosić”. |
| 2:45 | B | Halina: cards | „Opublikuj” on the first card → „Opublikowane! Szukamy pomocnika.” |
| 3:00 | B | Kuba: Start (refresh) | „Propozycja dla Ciebie”, „Dlaczego Ty?”: „600 m od Ciebie, znasz temat: telefon i komputer.” (with the key it may add „masz wolne popołudnia”) → „Chętnie pomogę” → „Wyślij”. |
| 3:25 | B, A as Halina | Halina → chat | „Kuba chce pomóc” → „Tak, zgadzam się”. Kuba writes „Może w czwartek o 17?”. Halina by voice: **„Dobrze, w czwartek o siedemnastej.”** → „Wyślij”. |
| 3:45 | B | chat → „Czy pomoc się odbyła?” | „Tak, odbyła się” on both sides (Kuba „1 godz.”), Halina „Dziękuję”. Kuba: „Moja historia pomocy”, Pomoce 2. |
| 4:05 | B | Halina: „Wydarzenia” | „Bingo w bibliotece” → „Zapisz się” + „Potrzebuję kogoś do towarzystwa” → „Podaj dalej”, close it. Kuba: bingo invitation, „Zobacz wydarzenie”. |
| 4:15 | B | both | Same screen in Młody and Prosty; Halina → high contrast, A++. `Alt+Tab` to slides. |
| 5:00 | A | slide 6 | Age-adaptive UI. |
| 5:30 | A | slide 7 | Safety and privacy. |
| 6:00 | A | slide 8 | Funding. |
| 6:20 | A | slides 9–10 | Close, „Dziękujemy”. |
| 7:00 | — | slide 10 | Buffer. Running late: cut slide 6 to two sentences, drop the 4:15 switch. |

Halina speaks, then waits: the app stops listening 2.5 s after her last word. If it cuts her off, B presses „Mów” again; the text already in the box stays. If the AI asks something unexpected, she answers in one short sentence; „Wystarczy” ends the conversation at any time.

## What if

| Problem | What we do |
|---|---|
| No network | Speech and AI stop. Halina types („Zawsze można też pisać.”); questions and cards come from the no-key fallbacks; reading falls back to the Mac's own voice. |
| Mic doesn't hear Halina | B types the same sentence into the box. Check the input device in System Settings → Sound. |
| AI takes more than 8 s | The screen shows „To trwa dłużej niż zwykle…” and category tiles. B taps „Telefon i komputer”. A: „Gdy AI nie odpowiada, senior nigdy nie czeka.” |
| A screen shows an error | „Spróbuj jeszcze raz” on the screen; if it repeats, go back to Start and continue with the next step. |
| Kuba gets no suggestion | Worker not running or not in fast mode: start `WORKER_FAST=1 pnpm worker`, wait 30 s, refresh. Meanwhile B opens „Ogłoszenia” in Kuba's bottom bar: Halina's announcement is on top. |
| Notification count doesn't move | The app checks every 30 s; refresh the page. Kuba's count sits on „Start” in the bottom bar, Halina's notifications are listed at the top of her Start (Prosty has no bar). With the Gazeta UI the count is on the bell in the top corner. |
| Anything worse | A: „Pokażemy nagranie z dzisiejszego ranka.” Backup video, A narrates the same lines. |

**Backup video:** `pitch/video/demo-draft.mp4` (in git; rebuild with `pnpm demo:record`).
