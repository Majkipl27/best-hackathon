# Release check — before the repo goes public (M9)

Run on 2026-12-05 22:33 against `origin` at `36064ec` by the Foundation agent.
The repository's visibility was **not** changed; Tomasz does that himself (steps below).

## What was scanned

- **Every commit reachable from `origin`'s branches**: `main`, `ai/main`, `evt/main`,
  `match/main`, `pitch/main`, `ui/main` — 151 commits, 351 file paths ever added. No tags on origin.
- **Every added line** of every commit (`git log --remotes=origin -p`) for:
  - Anthropic keys (`sk-ant-…`), Voyage keys (`pa-…`), other `sk-…` keys, GitHub tokens
    (`ghp_…`, `github_pat_…`), AWS keys (`AKIA…`), PostHog project keys (`phc_…`), long
    `Bearer …` tokens, `BEGIN … PRIVATE KEY` blocks;
  - `ANTHROPIC_API_KEY=` / `VOYAGE_API_KEY=` / `NEXT_PUBLIC_POSTHOG_KEY=` **with a value**;
  - `BETTER_AUTH_SECRET` / `HMAC_SECRET` / `CONTACT_ENC_KEY` with anything other than the
    `dev-only` placeholders from `.env.example`;
  - Polish phone-number shapes, compared with the ranges that are meant to be there.
- **Every file path ever added** for `.env` (except `.env.example`), `*.pem`, `*.key`, `id_rsa`,
  `*.p12`, `*.pfx`.

The scanner is in the repo: `pnpm secrets:check` (`tools/secrets_scan.py`). It prints matches with
the value redacted and exits 1 on any finding. A test with a planted fake key and a `.env` file
in a throw-away repo confirmed it catches both.

## What was found

**Nothing.**

- No key, token, private key or `.env` file in any commit on any branch.
- The only `ANTHROPIC_API_KEY=` / `VOYAGE_API_KEY=` occurrences are empty (in `.env.example`,
  and in two commands that deliberately blank the keys: `ANTHROPIC_API_KEY= VOYAGE_API_KEY= …`).
- `.env.example` holds only local-development placeholders (`dev-only-…` secrets, the docker
  compose database URL). They must never be used for a real deployment.
- Phone numbers: only the fake demo ranges (`600 000 0xx`, `500 100 0xx`, `600 100 9xx`, the
  C4 test numbers `690 444 10x`), the example `600 100 200`, and public helplines
  (`800 …`, `116 …`, `537 375 505`, the OPS line). No other numbers.

**One thing to know (not a secret):** commit metadata shows each author's name and e-mail
address (2 authors). Going public makes them visible on GitHub. If that's not wanted, it can't
be fixed without rewriting history; for future commits, turn on „Keep my email addresses
private” in GitHub → Settings → Emails.

## Steps for Tomasz: make the repo public and check it

1. Pull and re-run the scan right before switching (new commits may have landed):

   ```bash
   git fetch --all --prune && pnpm secrets:check
   ```

   It must end with `nothing found` (exit 0).
2. Switch visibility, either on the web — github.com/Majkipl27/best-hackathon → **Settings** →
   **General** → bottom „Danger Zone” → **Change repository visibility** → **Public** → confirm —
   or with the GitHub CLI:

   ```bash
   gh repo edit Majkipl27/best-hackathon --visibility public --accept-visibility-change-consequences
   ```

3. Check it opens without login:
   - open `https://github.com/Majkipl27/best-hackathon` in a **private / incognito** window
     (not signed in): README renders, `PROJECT.md` and `pitch/` open;
   - clone without credentials:

     ```bash
     GIT_TERMINAL_PROMPT=0 git clone https://github.com/Majkipl27/best-hackathon.git /tmp/pomozesz-public-check
     ```

     It must clone without asking for a password.
4. After a few minutes, look at **Security → Secret scanning** on GitHub (it runs on public repos):
   no alerts expected.
5. The last slide (`pitch/slides/index.html`) already shows `github.com/Majkipl27/best-hackathon`: click it once from the public window.
