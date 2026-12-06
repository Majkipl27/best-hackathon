# Rehearsal run sheet

> The run sheet from 22:35 (setup checklist, clock per slide, „what if” table) was committed empty in `c17242d`, so it is not in git. Only the browser and microphone part below is written so far; the rest still has to be redone by whoever has the original.

## Demo browser and microphone

**Browser: Microsoft Edge**, two profiles side by side (senior Halina, volunteer Kuba). Edge won the listening test: its Microsoft natural voices („Microsoft Zofia Online (Natural)”) read best, and `speak()` picks them on its own. The dev console shows the chosen voice as `[voice] …`.

1. Edge → profile icon → „Add profile” → one profile for Halina, one for Kuba. Sign in on `http://localhost:3000/start` in each (`600 000 001` and `600 000 002`, code `000000`).
2. **Headset mic**, plugged in before Edge starts. macOS: System Settings → Sound → Input → the headset. Laptop mics pick up the room and the speaker reading the question.
3. **Allow the microphone for localhost** in both profiles: open `http://localhost:3000/rozmowa`, press „Mów” and allow the microphone. Check it with the lock icon left of the address: Microphone must be allowed.
4. **Mic test that sends nothing:** on `/rozmowa` press „Mów”, say a long sentence with a pause in the middle, then wait. Listening ends about 2.5 s after the last word (`SILENCE_MS`), or press „Zakończ mówienie”. The words land in the text box; nothing is sent until „Wyślij”. Clear the box afterwards.
5. Edge and Chrome both send speech to a server for recognition and the natural voices are online too: the venue Wi-Fi must work. If it drops, „Mów” shows „Rozpoznawanie mowy teraz nie działa…” and Halina types; reading falls back to the local system voice.

**Fallback: Chrome** with the same two profiles. It reads with „Google polski” (or a downloaded Polish Premium voice on the Mac, see README „Głos lektora na demo”). Speech input behaves the same: it restarts by itself when the browser stops after a pause and keeps what was already heard.
