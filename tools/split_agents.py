#!/usr/bin/env python3
"""Split PROJECT.md + milestones.md into one spec file per agent/workstream.

Usage (from the folder that holds PROJECT.md and milestones.md):
    python3 tools/split_agents.py

Edit PROJECT.md / milestones.md, never the generated agents/*.md, then re-run.
"""
import os
import re
import sys

AGENTS = {
    "foundation": {
        "title": "Foundation",
        "tag": "FND",
        "role": "Repo, Docker, database schema and migrations, phone-only auth with fake OTP, shared types, app shell, worker runner, encryption helpers, seed runner, README.",
        "owns": "`db/` (except `db/seed-data/`), `lib/types.ts`, `lib/contracts/`, `lib/env.ts`, `lib/auth/`, `lib/crypto/`, `lib/http/`, `lib/account/`, `lib/notifications/`, `lib/safety/`, `lib/preferences/`, `lib/api/client.ts`, `lib/api/account.ts`, `worker/`, `docker-compose.yml`, `package.json`, app shell (`app/layout.tsx`, `app/providers.tsx`, temporary `app/(shell)/`), README, `STATUS.md` template, routes `/api/auth/*`, `/api/me*`, `/api/categories`, `/api/notifications*`, `/api/reports`, `/api/blocks`",
        "depends": "Nothing. You go first and **freeze `lib/types.ts` + schema at the end of M1**.",
        "sections": ["7", "11", "13"],
    },
    "ai": {
        "title": "AI & voice",
        "tag": "AI",
        "role": "Senior AI interview (voice mode) that turns everyday talk into one-tap announcements, custom announcement parsing, speech input/output helpers, embeddings, drafted first message.",
        "owns": "`lib/ai/`, `lib/voice/`, `lib/api/ai.ts`, `app/api/interview/`, `app/api/announcements/parse/`, `app/api/connections/[id]/draft-intro/`",
        "depends": "Frozen types + help categories from M1.",
        "sections": ["5.1", "5.2", "8", "12.4"],
    },
    "matching": {
        "title": "Matching",
        "tag": "MATCH",
        "role": "Announcements API, scoring with history, suggestion job with anti-spam limits, event invitations, „Ogłoszenia w okolicy\", offer/accept/decline/share-phone.",
        "owns": "`lib/matching/`, `lib/api/matching.ts`, `app/api/announcements/` (except parse), `app/api/suggestions/`, `app/api/connections/` (except confirm, thanks, draft-intro), `app/api/messages/`, job `buildSuggestions`",
        "depends": "Frozen types + seed data (with embeddings).",
        "sections": ["5.3", "5.4", "7", "9"],
    },
    "events": {
        "title": "Events & history",
        "tag": "EVT",
        "role": "Confirmations, „Dziękuję\" messages, volunteer history, events (sign-up, waitlist, companion announcements), senior event proposals, support resources and foundation contacts, reminder/escalation jobs.",
        "owns": "`lib/events/`, `lib/history/`, `lib/support/`, `lib/api/events.ts`, `app/api/events/`, `app/api/event-proposals/`, `app/api/history/`, `app/api/support/`, `app/api/connections/[id]/{confirm,thanks}/`, reminder/escalation jobs",
        "depends": "Frozen types + connections from Matching (M4).",
        "sections": ["5.2", "5.5", "5.6", "5.7", "7", "10"],
    },
    "ui": {
        "title": "UI",
        "tag": "UI",
        "role": "All screens incl. the voice-mode interview screen, design system and `/design-system` page, presets (Młody / Standard / Prosty), themes, font size, PostHog, accessibility (WCAG 2.2 AA).",
        "owns": "`app/(main)/`, `app/design-system/`, `components/`, `styles/`, `lib/copy/`, `lib/brand.ts`, `lib/analytics/`",
        "depends": "Contracts in §21; backend agents ship stub routes first, so build against those.",
        "sections": ["4", "5", "6", "11", "12"],
    },
    "pitch": {
        "title": "Pitch & data",
        "tag": "PITCH",
        "role": "Help categories, seed data (seniors, volunteers with histories, orgs, events incl. past editions, announcements, proposals), slides, 7-minute script, backup video, market and funding story.",
        "owns": "`db/seed-data/`, `docs/`, `pitch/`",
        "depends": "Nothing.",
        "sections": ["1", "2", "3", "4", "13", "14", "17"],
    },
}
ALWAYS = ["20", "21", "22", "15", "16", "18"]


def parse_sections(text):
    """Return {number: markdown} for '## N.' and '### N.M' headings."""
    lines = text.split("\n")
    heads = []
    for i, line in enumerate(lines):
        m = re.match(r"^(#{2,3}) (\d+[a-z]?(?:\.\d+)?)\.? ", line)
        if m:
            heads.append((i, len(m.group(1)), m.group(2)))
    out = {}
    for idx, (i, level, num) in enumerate(heads):
        end = len(lines)
        for j, lvl2, _ in heads[idx + 1:]:
            if lvl2 <= level:
                end = j
                break
        chunk = lines[i:end]
        # drop trailing separators / split markers
        while chunk and (not chunk[-1].strip() or chunk[-1].strip() == "---" or chunk[-1].startswith("<!-- split")):
            chunk.pop()
        out[num] = "\n".join(chunk)
    return out


def milestone_tasks(text, tag):
    """Keep milestone headings and the tasks tagged [TAG] or [ALL]."""
    out, current, buf = [], None, []
    for line in text.split("\n"):
        if line.startswith("## "):
            if current and buf:
                out.append(current + "\n" + "\n".join(buf))
            current, buf = line, []
        elif re.match(r"^- \[[ x]\] `\[(%s|ALL)\]`" % tag, line):
            buf.append(line)
        elif line.startswith("**Done when:**") and buf:
            buf.append("\n" + line)
    if current and buf:
        out.append(current + "\n" + "\n".join(buf))
    return "\n\n".join(out)


def main():
    root = os.getcwd()
    project = open(os.path.join(root, "PROJECT.md"), encoding="utf-8").read()
    milestones = open(os.path.join(root, "milestones.md"), encoding="utf-8").read()
    secs = parse_sections(project)
    os.makedirs(os.path.join(root, "agents"), exist_ok=True)
    for name, a in AGENTS.items():
        parts = [
            f"# Agent spec: {a['title']} (`[{a['tag']}]`)",
            "> Generated from `PROJECT.md` and `milestones.md` by `tools/split_agents.py`. Don't edit by hand: change the source files and re-run.",
            f"**Your job:** {a['role']}\n\n**You own:** {a['owns']}\n\n**Depends on:** {a['depends']}",
            "**Start of every session:** read `CLAUDE.md`, this file, `STATUS.md` and `git log --oneline -20 main`. **End of every task:** add a line to `STATUS.md`.\n\n**Rules:** only touch the folders you own (§11/§20). Never change `lib/types.ts`, `lib/contracts/`, the schema or `package.json` yourself; write a request in `STATUS.md` (§22). Build against the contracts in §21; backend agents ship stubs first. Commit small and often (the jury may check the git history).",
            "---",
            secs["0"],
            "---",
            "# Your sections",
        ]
        for num in a["sections"]:
            if num not in secs:
                sys.exit(f"Section {num} not found in PROJECT.md")
            parts.append(secs[num])
        parts += ["---", "# Your milestone tasks", milestone_tasks(milestones, a["tag"]) or "_No tagged tasks._"]
        parts += ["---", "# Shared reference"] + [secs[n] for n in ALWAYS]
        path = os.path.join(root, "agents", f"{name}.md")
        with open(path, "w", encoding="utf-8") as f:
            f.write("\n\n".join(parts).rstrip() + "\n")
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
