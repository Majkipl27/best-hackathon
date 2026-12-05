# Backup video: shot list

Recorded once the full core loop works on `main` (after checkpoint C4). Used only if the live demo
breaks (network, AI latency). Target length 2:45, the same as the live demo, so A can narrate the
same lines from `pitch/script.md` part 3 over it.

## Setup

- Fresh DB: `pnpm db:seed` on demo day, `WORKER_FAST=1 pnpm worker` running, then log in Halina (`600 000 001`) and Kuba (`600 000 002`),
  code `000000`.
- Screen 1920×1080, two Chrome windows side by side (left Halina in Prosty + A+, right Kuba in Młody).
- Record the screen with system audio on, so the app's spoken questions are heard
  (e.g. OBS: display capture + desktop audio + mic). Mouse cursor visible, no notifications.
- Halina's answers spoken into the headset mic, the same sentences as in the script.

## Shots (one continuous take is best; cut only between shots)

| # | Length | What happens on screen |
|---|---|---|
| 1 | 0:10 | Halina's home in Prosty: three tiles. |
| 2 | 0:45 | „Porozmawiajmy” → the app asks how to address her (heard) → „Pani Halino” → question about her day → the sentence about her grandson and heavy shopping → two cards with „bo Pani powiedziała: …”. |
| 3 | 0:10 | „Opublikuj” on „Pomoc w ustawieniu rozmów wideo z wnukiem”; status „Szukamy pomocnika”. |
| 4 | 0:20 | Kuba's home, „Propozycja dla Ciebie”: „Prośba od: Halina”, „Dlaczego Ty?”: „600 m od Ciebie, znasz temat: telefon i komputer, masz wolne przedpołudnia.” → „Chętnie pomogę” → drafted message → „Wyślij”. |
| 5 | 0:25 | Halina: „Kuba chce pomóc” → „Tak, zgadzam się” → chat: Kuba „Może w czwartek o 17?”, Halina answers by voice. |
| 6 | 0:20 | „Czy pomoc się odbyła?” → „Tak” on both sides (Kuba picks „1 godz.”) → Halina „Dziękuję” → Kuba's „Moja historia pomocy”: Pomoce 2, the new entry with its „Podziękowanie”. |
| 7 | 0:20 | Halina: „Wydarzenia” → bingo (400 m) → „Zapisz się” + „Potrzebuję kogoś do towarzystwa” → „Podaj dalej” (share sheet / QR). |
| 8 | 0:10 | Kuba's invitation to the bingo, „Dlaczego Ty?”: „800 m od Ciebie, znasz to miejsce: Biblioteka Miejska, masz wolne przedpołudnia, brakuje jeszcze 1 osoby.” |
| 9 | 0:15 | Same screen in Młody and Prosty side by side, then high contrast and A++. |

## Files

- Export MP4 (H.264, 1080p) to `pitch/backup-video.mp4` only if it is under ~50 MB; otherwise keep it
  on the presentation laptop and a USB stick and write its location here.
- Test playback on the presentation laptop the evening before.
