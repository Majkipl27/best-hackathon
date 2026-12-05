#!/usr/bin/env python3
"""Secrets check of the whole git history before the repo goes public (M9).

Usage (from the repo root):  git fetch --all --prune && pnpm secrets:check
Scans every commit reachable from origin's branches (all added lines and every file path ever
added) for API keys, tokens, private keys, .env files and env vars with a real value.
Prints matches with the value redacted, never the secret itself. Exit 1 when anything is found.
Phone numbers are listed only as a count of distinct numbers outside the known fake/public ranges.
"""
import re
import subprocess
import sys

REFS = ["--remotes=origin"]

PATTERNS = {
    "anthropic key": re.compile(r"sk-ant-[A-Za-z0-9_\-]{10,}"),
    "voyage key": re.compile(r"\bpa-[A-Za-z0-9_\-]{20,}"),
    "sk- style key": re.compile(r"\bsk-[A-Za-z0-9]{20,}"),
    "github token": re.compile(r"\b(?:ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{20,}"),
    "aws key": re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    "posthog key": re.compile(r"\bphc_[A-Za-z0-9]{20,}"),
    "private key": re.compile(r"BEGIN [A-Z ]*PRIVATE KEY"),
    "bearer token": re.compile(r"Bearer\s+[A-Za-z0-9\-_\.]{30,}"),
    # A key variable with a value (an empty `KEY=` used to blank keys in commands is fine).
    "env var with value": re.compile(
        r"\b(ANTHROPIC_API_KEY|VOYAGE_API_KEY|NEXT_PUBLIC_POSTHOG_KEY)=[\"']?[^\s\"'#]{6,}"
    ),
    # Secrets other than the dev placeholders from .env.example.
    "non-dev secret": re.compile(
        r"\b(BETTER_AUTH_SECRET|HMAC_SECRET)=[\"']?(?!dev-only)[^\s\"'#]{8,}"
        r"|\bCONTACT_ENC_KEY=[\"']?(?!ZGV2LW9ubHkt)[A-Za-z0-9+/=]{20,}"
    ),
}
BAD_PATHS = re.compile(r"(^|/)\.env($|\.(?!example$))|\.pem$|\.key$|id_rsa|\.p12$|\.pfx$")

PHONE = re.compile(r"(?<![\d\w])(?:\+48[\s-]?)?[4-8]\d{2}[\s-]?\d{3}[\s-]?\d{3}(?!\d)")
# Fake seed / test ranges and public helplines that are meant to be in the repo.
PHONE_OK = re.compile(
    r"^(600000\d{3}|5001000\d{2}|5001009\d{2}|6001009\d{2}|600100200|690444\d{3}|800\d{6}|537375505)$"
)


def git(*args: str) -> str:
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True,
                          errors="replace").stdout


def redact(value: str) -> str:
    return value[:6] + "…[redacted]"


def main() -> int:
    commits = git("rev-list", *REFS).split()
    paths = sorted(set(filter(None, git("log", *REFS, "--name-only", "--format=").splitlines())))
    found: dict[tuple[str, str, str], set[str]] = {}

    for p in paths:
        if BAD_PATHS.search(p):
            found.setdefault(("secret-looking file", p, p), set()).add("-")

    commit = path = ""
    phones: set[str] = set()
    for line in git("log", *REFS, "-p", "--no-color", "--format=commit %H").splitlines():
        if line.startswith("commit "):
            commit = line.split()[1][:8]
        elif line.startswith("+++ "):
            path = line[6:].strip()
        elif line.startswith("+") and not line.startswith("+++"):
            for name, rx in PATTERNS.items():
                for m in rx.finditer(line):
                    found.setdefault((name, path, redact(m.group(0))), set()).add(commit)
            for m in PHONE.finditer(line):
                n = re.sub(r"\D", "", m.group(0))[-9:]
                if not PHONE_OK.match(n):
                    phones.add(n)

    print(f"secrets check: {len(commits)} commits on origin, {len(paths)} paths ever added")
    for (name, p, v), cs in sorted(found.items()):
        print(f"  FOUND {name}: {p}: {v} ({len(cs)} commit(s): {', '.join(sorted(cs))[:60]})")
    print(f"  phone-like numbers outside the fake/public ranges: {len(phones)} "
          "(check by hand: `git log --remotes=origin -p | grep -n <number>`)")
    if not found:
        print("  nothing found")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
