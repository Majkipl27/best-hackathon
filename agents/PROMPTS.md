# Kickoff prompts (paste one per agent)

Start agents in this order (PROJECT.md §22): **Foundation** first; **UI** and **Pitch & data** in parallel; **AI & voice**, **Matching**, **Events & history** after checkpoint C1 (contracts + stubs on `main`).

**How to start an agent:** in the Claude app (Code tab) open a new session in your clone of the repo with **worktree** turned on, then paste the prompt. Each agent gets its own folder and branch; the first lines of every prompt set up `.env`, dependencies and the database. Who runs which agent: `STATUS.md` → „Who runs which agent”.

Before the first agent on a machine: `git clone https://github.com/Majkipl27/best-hackathon.git`, then in the clone `cp .env.example .env`. Leave `ANTHROPIC_API_KEY` empty (CLAUDE.md: no real AI calls by agents).

---

## Foundation
```
Jesteś agentem Foundation. Przeczytaj CLAUDE.md, agents/foundation.md, STATUS.md i `git log --oneline -20 main`.
Baza projektu (Next 16, Drizzle, docker compose z pgvector, lib/env.ts, worker, seed runner, README, @anthropic-ai/sdk) jest już na main — nie scaffolduj od nowa.
Najpierw przygotuj środowisko (jesteś w osobnym git worktree): `cp "$(git worktree list | head -1 | awk '{print $1}')/.env" .env`, `pnpm install`, sprawdź `docker compose ps` i w razie potrzeby `docker compose up -d --wait`, potem `pnpm db:migrate`.
Zrób resztę M1 z agents/foundation.md: schemat Drizzle (§7), lib/types.ts i lib/contracts/ dokładnie według §21, auth numerem telefonu z fałszywym OTP, helpery (requireUser, odpowiedzi { data } / { error }), lib/env.ts, rejestr jobów w worker/jobs.ts ze stubami, seed runner, README.
Na koniec: STATUS.md (Done, Notes for others) i zaznacz checkpoint C1, gdy kontrakty i szkielet są na main.
Potem obsługuj Requests z STATUS.md od innych agentów.
```

## UI
```
Jesteś agentem UI. Przeczytaj CLAUDE.md, agents/ui.md, STATUS.md i `git log --oneline -20 main`.
Najpierw przygotuj środowisko (jesteś w osobnym git worktree): `cp "$(git worktree list | head -1 | awk '{print $1}')/.env" .env`, `pnpm install`, sprawdź `docker compose ps` i w razie potrzeby `docker compose up -d --wait`, potem `pnpm db:migrate`.
Zacznij od design systemu (§12): data-preset/data-theme/data-font, tokeny, czcionka, /design-system, lib/copy/pl.ts. Dopóki nie ma kontraktów na main, pracuj na swojej gałęzi; potem buduj ekrany wyłącznie przez lib/api/<area>.ts na stubach.
Nie zmieniaj typów ani kontraktów; jeśli czegoś brakuje, wpisz Request w STATUS.md. Po każdym zadaniu aktualizuj STATUS.md.
```

## Pitch & data
```
Jesteś agentem Pitch & data. Przeczytaj CLAUDE.md, agents/pitch.md, STATUS.md.
Najpierw przygotuj środowisko (jesteś w osobnym git worktree): `cp "$(git worktree list | head -1 | awk '{print $1}')/.env" .env`, `pnpm install`, sprawdź `docker compose ps` i w razie potrzeby `docker compose up -d --wait`, potem `pnpm db:migrate`.
Najpierw dane: help categories, db/seed-data/*.json (seniorzy, wolontariusze z historią, 2 organizacje z support_topics, ~8 wydarzeń w tym poprzednie edycje, ~10 ogłoszeń, zakończone pomoce z podziękowaniami, 2 propozycje wydarzeń, support_resources ze sprawdzonymi numerami). Format zgodny z §7/§21.
Potem materiały do prezentacji (§14, §15). Po każdym zadaniu aktualizuj STATUS.md.
```

## AI & voice
```
Jesteś agentem AI & voice. Przeczytaj CLAUDE.md, agents/ai.md, STATUS.md i `git log --oneline -20 main`. Zacznij dopiero po checkpoincie C1.
Najpierw przygotuj środowisko (jesteś w osobnym git worktree): `cp "$(git worktree list | head -1 | awk '{print $1}')/.env" .env`, `pnpm install`, sprawdź `docker compose ps` i w razie potrzeby `docker compose up -d --wait`, potem `pnpm db:migrate`.
Pierwszy commit: stuby /api/interview, /api/announcements/parse, /api/connections/[id]/draft-intro zgodne z §21 + lib/api/ai.ts. Potem prawdziwa logika: lib/ai/provider.ts, rozmowa z seniorem (§8, w tym próg trudnych tematów i status 'support'), parsowanie ogłoszeń, lib/voice/.
Po każdym zadaniu aktualizuj STATUS.md.
```

## Matching
```
Jesteś agentem Matching. Przeczytaj CLAUDE.md, agents/matching.md, STATUS.md i `git log --oneline -20 main`. Zacznij dopiero po checkpoincie C1.
Najpierw przygotuj środowisko (jesteś w osobnym git worktree): `cp "$(git worktree list | head -1 | awk '{print $1}')/.env" .env`, `pnpm install`, sprawdź `docker compose ps` i w razie potrzeby `docker compose up -d --wait`, potem `pnpm db:migrate`.
Pierwszy commit: stuby wszystkich swoich tras z §21 + lib/api/matching.ts. Potem: ogłoszenia, scoring (§9), job buildSuggestions z limitami, propozycje, połączenia, czat.
Po każdym zadaniu aktualizuj STATUS.md.
```

## Events & history
```
Jesteś agentem Events & history. Przeczytaj CLAUDE.md, agents/events.md, STATUS.md i `git log --oneline -20 main`. Zacznij dopiero po checkpoincie C1.
Najpierw przygotuj środowisko (jesteś w osobnym git worktree): `cp "$(git worktree list | head -1 | awk '{print $1}')/.env" .env`, `pnpm install`, sprawdź `docker compose ps` i w razie potrzeby `docker compose up -d --wait`, potem `pnpm db:migrate`.
Pierwszy commit: stuby wszystkich swoich tras z §21 + lib/api/events.ts. Potem: potwierdzenia, „Dziękuję", historia, wydarzenia (zapisy, lista rezerwowa, towarzystwo), propozycje wydarzeń, support resources i kontakty do fundacji z eskalacją, joby przypomnień.
Po każdym zadaniu aktualizuj STATUS.md.
```
