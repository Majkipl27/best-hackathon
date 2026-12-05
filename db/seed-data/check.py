#!/usr/bin/env python3
"""Demo-fact check for db/seed-data (no dependencies): `python3 db/seed-data/check.py`.

`pnpm db:seed --check` (Foundation) validates the format and the references. This script checks
what the live demo relies on. It repeats the runner's placement (db/seed/ids.ts seededRandom +
lib/account/districts.ts fuzzPoint), so the distances below are the ones the app will show.
"""
import hashlib
import json
import math
import re
import sys
from pathlib import Path

DIR = Path(__file__).resolve().parent
ROOT = DIR.parent.parent
errors: list[str] = []


def load(name):
    return json.loads((DIR / name).read_text(encoding="utf-8"))


# ---- the runner's placement, ported 1:1 (verified against the TypeScript output)
M = 0xFFFFFFFF


def s32(x):
    x &= M
    return x - (1 << 32) if x & 0x80000000 else x


def imul(a, b):
    return s32((a & M) * (b & M))


def seeded_random(seed):
    state = [s32(int.from_bytes(hashlib.sha1(seed.encode()).digest()[:4], "little"))]

    def r():
        state[0] = s32(state[0] + 0x6D2B79F5)
        a = state[0]
        t = imul(a ^ ((a & M) >> 15), 1 | a)
        t = s32(t + imul(t ^ ((t & M) >> 7), 61 | t)) ^ t
        return ((t ^ ((t & M) >> 14)) & M) / 4294967296

    return r


src = (ROOT / "lib/account/districts.ts").read_text(encoding="utf-8")
DISTRICTS = {
    (m.group(1) or m.group(2)): (float(m.group(3)), float(m.group(4)))
    for m in re.finditer(r'(?:"([^"]+)"|([A-Za-zÀ-ž]+)): \{ lat: ([\d.]+), lng: ([\d.]+) \}', src)
}
CITY_CENTER = (50.2945, 18.6714)


def place(district, seed_key):
    lat, lng = DISTRICTS.get(district, CITY_CENTER)
    r = seeded_random(seed_key)
    meters = 300 + r() * 200
    angle = r() * 2 * math.pi
    return (lat + meters * math.cos(angle) / 111_320,
            lng + meters * math.sin(angle) / (111_320 * math.cos(math.radians(lat))))


def metres(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


people = {p["key"]: p for p in load("people.json")}
events = {e["key"]: e for e in load("events.json")}
anns = {a["key"]: a for a in load("announcements.json")}
conns = load("connections.json")
cats = [c["slug"] for c in load("categories.json")]
support = load("support-resources.json")
orgs = load("organizations.json")

# Categories must keep Foundation's default slugs and order (ids 1..n; lib/ai uses the slugs).
defaults = re.findall(r'slug: "([^"]+)"', (ROOT / "db/seed/defaults.ts").read_text(encoding="utf-8"))
if cats != defaults:
    errors.append(f"categories.json slugs/order differ from db/seed/defaults.ts: {cats} vs {defaults}")

for p in people.values():
    if p["district"] not in DISTRICTS:
        errors.append(f"people.json {p['key']}: district {p['district']!r} unknown to lib/account/districts.ts")
for e in events.values():
    if e["district"] not in DISTRICTS:
        errors.append(f"events.json {e['key']}: district {e['district']!r} unknown")

halina, kuba = people["halina"], people["student-kuba"]
h = place(halina["district"], "person:halina")
d_kuba = metres(h, place(kuba["district"], "person:student-kuba"))
if not 550 <= d_kuba <= 650:
    errors.append(f"Kuba should live ~600 m from Halina, is {d_kuba:.0f} m")
next_bingo = events["bingo-next-1"]
d_lib = metres(h, place(next_bingo["district"], "event:bingo-next-1"))
if not 350 <= d_lib <= 450:
    errors.append(f"the next bingo should be ~400 m from Halina, is {d_lib:.0f} m")
if next_bingo["day"] != 3:
    errors.append("the next bingo must be day 3 (Wednesday when seeded on Sunday, demo day)")
if halina["addressForm"] is not None:
    errors.append("Halina's addressForm must be null (the interview asks it live)")
if any(a["senior"] == "halina" for a in anns.values()):
    errors.append("Halina must start without announcements")
if any(s["person"] in {"halina", "student-kuba"} for s in next_bingo["signups"]):
    errors.append("Halina and Kuba sign up for the next bingo live, not in the seed")
helpers = sum(s["role"] == "helper" for s in next_bingo["signups"])
if helpers >= next_bingo["volunteersNeeded"]:
    errors.append("the next bingo must still need a helper (Kuba's invitation)")

kuba_cats = set(kuba["volunteer"]["categories"])
if any(a["status"] == "open" and a["category"] in kuba_cats for a in anns.values()):
    errors.append("an open announcement in Kuba's categories would use up his suggestion quota before the demo")
if kuba["volunteer"]["suggestFrequency"] == "daily":
    errors.append("Kuba needs few_weekly to get both Halina's announcement and the bingo invitation")
if not any(c["helper"] == "student-kuba" and c["status"] == "done"
           and anns[c["announcement"]]["category"] == "telefon-komputer" for c in conns):
    errors.append("Kuba needs a finished phone help („pomagałeś już z telefonem”)")
if not any(s["person"] == "student-kuba" and s["role"] == "helper" for s in events["bingo-past-1"]["signups"]):
    errors.append("Kuba must have helped at last week's bingo")
# Matching drops an event invitation unless the volunteer is free in that slot (lib/matching/scoring.ts).
h = int(next_bingo["time"][:2])
slot = "morning" if h < 12 else "afternoon" if h < 17 else "evening"
if not kuba["volunteer"]["availability"][slot]:
    errors.append(f"Kuba must be free on {slot}s, or he never gets the next-bingo invitation")
# A volunteer gets at most 1 event invitation a week (lib/matching/jobs.ts EVENT_LIMIT): if other
# upcoming events still need helpers, Kuba's one invitation could go to one of them, not the bingo.
for e in events.values():
    going = sum(s["role"] == "helper" and s["status"] == "going" for s in e["signups"])
    if e["key"] != "bingo-next-1" and e["day"] > 0 and going < e["volunteersNeeded"]:
        errors.append(f"events.json {e['key']}: still needs helpers, Kuba's one invitation could go there")
if events["bingo-past-1"]["day"] != -4:
    errors.append("last week's bingo must be day -4 (Wednesday before demo day)")

for c in conns:
    a = anns[c["announcement"]]
    expected = {"done": "done", "accepted": "matched", "offered": "open"}.get(c["status"])
    if expected and a["status"] != expected:
        errors.append(f"connections {c['key']}: {c['status']} but announcement is {a['status']}")
    if c["status"] == "done":
        who = {x["person"] for x in c["confirmations"] if x["outcome"] == "ok"}
        if who != {c["helper"], a["senior"]}:
            errors.append(f"connections {c['key']}: done without two ok confirmations")
    if "thanks" in c and c["status"] != "done":
        errors.append(f"connections {c['key']}: thanks before the help is done")

topics = {"zdrowie", "kryzys", "samotnosc", "przemoc", "socjalne", "oszustwo", "demencja"}
# OPS (the city's social-help centre) is shown for every topic (§5.2), so it covers `socjalne`.
ops = [s for s in support if s["phone"] == "32 335 96 00"]
if not ops or ops[0]["topic"] != "all":
    errors.append("support-resources.json: the OPS line must have topic \"all\" (shown on every support screen)")
missing = topics - {s["topic"] for s in support} - ({"socjalne"} if ops else set())
if missing:
    errors.append(f"support-resources.json: no number for {missing}")
for s in support:
    if not s["phone"].replace(" ", "").isdigit():
        errors.append(f"support-resources.json {s['key']}: phone must be digits and spaces")
for o in orgs:
    if not set(o["supportTopics"]) <= topics:
        errors.append(f"organizations.json {o['key']}: unknown support topic")

if not any(o["kind"] == "city" and o["members"] for o in orgs):
    errors.append("organizations.json: needs a kind \"city\" organization with a member (escalations, reports)")

if errors:
    print("\n".join(f"✗ {e}" for e in errors))
    sys.exit(1)
print(f"✓ demo facts OK: Kuba–Halina {d_kuba:.0f} m, next bingo–Halina {d_lib:.0f} m, "
      f"{sum(a['status'] == 'open' for a in anns.values())} open announcements, "
      f"{sum(c['status'] == 'done' for c in conns)} finished helps, {len(support)} support numbers. "
      "Format: run `pnpm db:seed --check`.")
