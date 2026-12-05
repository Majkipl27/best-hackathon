# Kickoff prompts (paste one per agent)

Start agents in this order (PROJECT.md §22): **Foundation** first; **UI** and **Pitch & data** in parallel; **AI & voice**, **Matching**, **Events & history** after checkpoint C1 (contracts + stubs on `main`).

Each agent works in its own branch / worktree, e.g. `git worktree add ../pomozesz-ai -b ai/main`.

---

## Foundation
```
Jesteś agentem Foundation. Przeczytaj CLAUDE.md, agents/foundation.md, STATUS.md i `git log --oneline -20 main`.
Zrób M1 z agents/foundation.md: scaffold Next.js, docker compose z pgvector, schemat Drizzle (§7), lib/types.ts i lib/contracts/ dokładnie według §21, auth numerem telefonu z fałszywym OTP, helpery (requireUser, odpowiedzi { data } / { error }), lib/env.ts, rejestr jobów w worker/jobs.ts ze stubami, seed runner, README.
Na koniec: STATUS.md (Done, Notes for others) i zaznacz checkpoint C1, gdy kontrakty i szkielet są na main.
Potem obsługuj Requests z STATUS.md od innych agentów.
```

## UI
```
Jesteś agentem UI. Przeczytaj CLAUDE.md, agents/ui.md, STATUS.md i `git log --oneline -20 main`.
Zacznij od design systemu (§12): data-preset/data-theme/data-font, tokeny, czcionka, /design-system, lib/copy/pl.ts. Dopóki nie ma kontraktów na main, pracuj na swojej gałęzi; potem buduj ekrany wyłącznie przez lib/api/<area>.ts na stubach.
Nie zmieniaj typów ani kontraktów; jeśli czegoś brakuje, wpisz Request w STATUS.md. Po każdym zadaniu aktualizuj STATUS.md.
```

## Pitch & data
```
Jesteś agentem Pitch & data. Przeczytaj CLAUDE.md, agents/pitch.md, STATUS.md.
Najpierw dane: help categories, db/seed-data/*.json (seniorzy, wolontariusze z historią, 2 organizacje z support_topics, ~8 wydarzeń w tym poprzednie edycje, ~10 ogłoszeń, zakończone pomoce z podziękowaniami, 2 propozycje wydarzeń, support_resources ze sprawdzonymi numerami). Format zgodny z §7/§21.
Potem materiały do prezentacji (§14, §15). Po każdym zadaniu aktualizuj STATUS.md.
```

## AI & voice
```
Jesteś agentem AI & voice. Przeczytaj CLAUDE.md, agents/ai.md, STATUS.md i `git log --oneline -20 main`. Zacznij dopiero po checkpoincie C1.
Pierwszy commit: stuby /api/interview, /api/announcements/parse, /api/connections/[id]/draft-intro zgodne z §21 + lib/api/ai.ts. Potem prawdziwa logika: lib/ai/provider.ts, rozmowa z seniorem (§8, w tym próg trudnych tematów i status 'support'), parsowanie ogłoszeń, lib/voice/.
Po każdym zadaniu aktualizuj STATUS.md.
```

## Matching
```
Jesteś agentem Matching. Przeczytaj CLAUDE.md, agents/matching.md, STATUS.md i `git log --oneline -20 main`. Zacznij dopiero po checkpoincie C1.
Pierwszy commit: stuby wszystkich swoich tras z §21 + lib/api/matching.ts. Potem: ogłoszenia, scoring (§9), job buildSuggestions z limitami, propozycje, połączenia, czat.
Po każdym zadaniu aktualizuj STATUS.md.
```

## Events & history
```
Jesteś agentem Events & history. Przeczytaj CLAUDE.md, agents/events.md, STATUS.md i `git log --oneline -20 main`. Zacznij dopiero po checkpoincie C1.
Pierwszy commit: stuby wszystkich swoich tras z §21 + lib/api/events.ts. Potem: potwierdzenia, „Dziękuję", historia, wydarzenia (zapisy, lista rezerwowa, towarzystwo), propozycje wydarzeń, support resources i kontakty do fundacji z eskalacją, joby przypomnień.
Po każdym zadaniu aktualizuj STATUS.md.
```
