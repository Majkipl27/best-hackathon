#!/usr/bin/env python3
"""Sanity check for db/seed-data/*.json (no dependencies): `python3 db/seed-data/check.py`.

Checks JSON syntax, unique ids, foreign keys, enum values from PROJECT.md §7/§21,
ISO timestamps, and the demo-critical facts the pitch relies on (distances, histories).
"""
import json
import math
import sys
from datetime import datetime
from pathlib import Path

DIR = Path(__file__).resolve().parent
errors: list[str] = []


def load(name):
    with open(DIR / name, encoding="utf-8") as f:
        return json.load(f)


def err(msg):
    errors.append(msg)


def enum(where, value, allowed):
    if value not in allowed:
        err(f"{where}: {value!r} not in {sorted(allowed)}")


def iso(where, value, nullable=False):
    if value is None and nullable:
        return None
    try:
        dt = datetime.fromisoformat(value)
        if dt.tzinfo is None:
            err(f"{where}: timestamp without offset: {value}")
        return dt
    except (TypeError, ValueError):
        err(f"{where}: not an ISO timestamp: {value!r}")
        return None


def km(a, b):
    r = 6371.0
    la1, lo1, la2, lo2 = map(math.radians, (a["lat"], a["lng"], b["lat"], b["lng"]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def unique(name, rows, key="id"):
    ids = [r[key] for r in rows]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        err(f"{name}: duplicate {key}: {dup}")
    return set(ids)


cats = load("help_categories.json")
profiles = load("profiles.json")
vsets = load("volunteer_settings.json")
orgs = load("organizations.json")
members = load("org_members.json")
events = load("events.json")
signups = load("event_signups.json")
proposals = load("event_proposals.json")
anns = load("announcements.json")
conns = load("connections.json")
msgs = load("messages.json")
confs = load("confirmations.json")
thanks = load("thanks.json")
support = load("support_resources.json")
districts = {d["name"] for d in load("reference/districts.json")}

cat_ids = unique("help_categories", cats)
unique("help_categories", cats, "slug")
p_ids = unique("profiles", profiles)
unique("profiles", profiles, "phone")
o_ids = unique("organizations", orgs)
e_ids = unique("events", events)
ep_ids = unique("event_proposals", proposals)
a_ids = unique("announcements", anns)
c_ids = unique("connections", conns)
unique("messages", msgs)
unique("thanks", thanks)
unique("thanks", thanks, "connectionId")
unique("support_resources", support)
P = {p["id"]: p for p in profiles}
A = {a["id"]: a for a in anns}
EV = {e["id"]: e for e in events}

TOPICS = {"zdrowie", "kryzys", "samotnosc", "przemoc", "socjalne", "oszustwo", "demencja"}

for p in profiles:
    w = f"profiles {p['firstName']}"
    enum(w, p["preset"], {"mlody", "standard", "prosty"})
    enum(w, p["theme"], {"light", "dark", "contrast"})
    enum(w, p["fontScale"], {1, 2, 3})
    enum(w, p["ageRange"], {"18-34", "35-64", "65+"})
    enum(w, p["district"], districts)
    if not p["phone"].startswith("+48") or len(p["phone"]) != 12:
        err(f"{w}: phone must be +48 and 9 digits")
    if p["isSenior"] and p["ageRange"] != "65+":
        err(f"{w}: senior without 65+")
    iso(w, p["createdAt"])

for v in vsets:
    w = f"volunteer_settings {v['userId']}"
    if v["userId"] not in p_ids or not P[v["userId"]]["canHelp"]:
        err(f"{w}: unknown user or canHelp=false")
    if not set(v["categories"]) <= cat_ids:
        err(f"{w}: unknown category")
    enum(w, v["suggestFrequency"], {"daily", "few_weekly", "urgent_only"})
    if set(v["availability"]) != {"morning", "afternoon", "evening", "weekend"}:
        err(f"{w}: availability keys")
helpers_without_settings = {p["id"] for p in profiles if p["canHelp"]} - {v["userId"] for v in vsets}
if helpers_without_settings:
    err(f"volunteer_settings missing for {helpers_without_settings}")

for o in orgs:
    enum(f"organizations {o['name']}", o["kind"], {"foundation", "library", "senior_club", "city", "other"})
    for t in o["supportTopics"]:
        enum(f"organizations {o['name']}", t, TOPICS)
for m in members:
    if m["orgId"] not in o_ids or m["userId"] not in p_ids:
        err(f"org_members: bad ref {m}")
    enum("org_members", m["role"], {"admin", "member"})

for e in events:
    w = f"events {e['title']} {e['startsAt'][:10]}"
    if e["orgId"] not in o_ids:
        err(f"{w}: unknown org")
    if e["createdBy"] not in {m["userId"] for m in members if m["orgId"] == e["orgId"]}:
        err(f"{w}: createdBy is not a member of the org")
    if e["fromProposalId"] is not None and e["fromProposalId"] not in ep_ids:
        err(f"{w}: unknown proposal")
    s, en = iso(w, e["startsAt"]), iso(w, e["endsAt"])
    if s and en and en <= s:
        err(f"{w}: ends before it starts")
    iso(w, e["createdAt"])
    if set(e["accessibility"]) - {"wheelchair", "toilet", "quietRoom", "notes"}:
        err(f"{w}: unknown accessibility key")

pairs = set()
for s in signups:
    w = f"event_signups {s['eventId'][-2:]}/{s['userId'][-2:]}"
    if s["eventId"] not in e_ids or s["userId"] not in p_ids:
        err(f"{w}: bad ref")
    if (s["eventId"], s["userId"]) in pairs:
        err(f"{w}: duplicate sign-up")
    pairs.add((s["eventId"], s["userId"]))
    enum(w, s["role"], {"participant", "helper"})
    enum(w, s["status"], {"going", "waitlist", "cancelled"})
    if s["role"] == "helper" and not P[s["userId"]]["canHelp"]:
        err(f"{w}: helper who cannot help")
    if s["needsCompanion"] != (s["companionAnnouncementId"] is not None):
        err(f"{w}: needsCompanion and companionAnnouncementId disagree")
    if s["companionAnnouncementId"] and A[s["companionAnnouncementId"]]["eventId"] != s["eventId"]:
        err(f"{w}: companion announcement linked to another event")
for e in events:
    going = sum(1 for s in signups if s["eventId"] == e["id"] and s["role"] == "participant" and s["status"] == "going")
    if e["capacity"] is not None and going > e["capacity"]:
        err(f"events {e['title']}: over capacity")

for pr in proposals:
    w = f"event_proposals {pr['id'][-2:]}"
    if pr["seniorId"] not in p_ids or not P[pr["seniorId"]]["isSenior"]:
        err(f"{w}: not a senior")
    enum(w, pr["status"], {"new", "accepted", "declined"})
    if pr["eventId"] and EV[pr["eventId"]]["fromProposalId"] != pr["id"]:
        err(f"{w}: event does not point back to the proposal")

for a in anns:
    w = f"announcements {a['title']}"
    if a["seniorId"] not in p_ids or not P[a["seniorId"]]["isSenior"]:
        err(f"{w}: not a senior")
    if a["categoryId"] not in cat_ids:
        err(f"{w}: unknown category")
    if a["district"] != P[a["seniorId"]]["district"]:
        err(f"{w}: district differs from the senior's")
    for m in a["mode"]:
        enum(w, m, {"in_person", "phone"})
    enum(w, a["urgency"], {"normal", "soon", "urgent"})
    enum(w, a["source"], {"interview", "custom", "event_companion"})
    enum(w, a["status"], {"open", "matched", "done", "cancelled"})
    if (a["source"] == "event_companion") != (a["eventId"] is not None):
        err(f"{w}: eventId only for event_companion")
    if a["eventId"] and a["eventId"] not in e_ids:
        err(f"{w}: unknown event")
    iso(w, a["startsAt"], nullable=True)
    iso(w, a["createdAt"])

for c in conns:
    w = f"connections {c['id'][-2:]}"
    a = A.get(c["announcementId"])
    if not a or c["helperId"] not in p_ids or c["seniorId"] != a["seniorId"]:
        err(f"{w}: bad ref")
        continue
    if not P[c["helperId"]]["canHelp"] or c["helperId"] == c["seniorId"]:
        err(f"{w}: helper cannot help")
    enum(w, c["status"], {"offered", "accepted", "declined", "done", "problem", "cancelled"})
    expected = {"done": "done", "accepted": "matched", "offered": "open"}.get(c["status"])
    if expected and a["status"] != expected:
        err(f"{w}: connection {c['status']} but announcement {a['status']}")
    if c["status"] == "done":
        mine = [x for x in confs if x["connectionId"] == c["id"]]
        if {x["userId"] for x in mine} != {c["helperId"], c["seniorId"]} or any(x["outcome"] != "ok" for x in mine):
            err(f"{w}: done without two ok confirmations")
for a in anns:
    if a["status"] in {"matched", "done"} and not any(c["announcementId"] == a["id"] for c in conns):
        err(f"announcements {a['title']}: {a['status']} without a connection")

for m in msgs:
    c = next((x for x in conns if x["id"] == m["connectionId"]), None)
    if not c or m["senderId"] not in {c["helperId"], c["seniorId"]}:
        err(f"messages {m['id'][-2:]}: sender not in the connection")
    iso("messages", m["createdAt"])
for t in thanks:
    c = next((x for x in conns if x["id"] == t["connectionId"]), None)
    if not c or c["status"] != "done" or t["fromId"] != c["seniorId"] or t["toId"] != c["helperId"]:
        err(f"thanks {t['id'][-2:]}: must go from the senior to the helper of a done connection")

for s in support:
    w = f"support_resources {s['name']}"
    enum(w, s["topic"], TOPICS | {"all"})
    if not s["phone"].replace(" ", "").isdigit():
        err(f"{w}: phone must be digits and spaces")
    iso(w, s["verifiedAt"])
covered = {s["topic"] for s in support}
if TOPICS - covered:
    err(f"support_resources: no resource for {TOPICS - covered}")

# ---- demo-critical facts (PROJECT.md §4 demo story)
by_name = {p["firstName"]: p for p in profiles}
halina, kuba = by_name["Halina"], by_name["Kuba"]
d = km(halina["geo"], kuba["geo"])
if not 0.55 <= d <= 0.68:
    err(f"Kuba should live ~600 m from Halina, is {d * 1000:.0f} m")
bingo = [e for e in events if e["title"] == "Bingo w bibliotece"]
d_lib = km(halina["geo"], bingo[0]["geo"])
if not 0.35 <= d_lib <= 0.45:
    err(f"the library should be ~400 m from Halina, is {d_lib * 1000:.0f} m")
if halina["addressForm"] is not None:
    err("Halina's addressForm must be null (the interview asks it live)")
if any(a["seniorId"] == halina["id"] for a in anns):
    err("Halina must start without announcements")
kuba_cats = next(v for v in vsets if v["userId"] == kuba["id"])["categories"]
if any(a["status"] == "open" and a["categoryId"] in kuba_cats for a in anns):
    err("an open announcement in Kuba's categories would use up his suggestion quota before the demo")
phone_cat = next(c["id"] for c in cats if c["slug"] == "telefon")
if not any(c["helperId"] == kuba["id"] and c["status"] == "done" and A[c["announcementId"]]["categoryId"] == phone_cat for c in conns):
    err("Kuba needs a finished phone help („pomagałeś już z telefonem”)")
last_bingo = max((e for e in bingo if e["startsAt"] < "2026-12-06"), key=lambda e: e["startsAt"])
if not any(s["eventId"] == last_bingo["id"] and s["userId"] == kuba["id"] and s["role"] == "helper" for s in signups):
    err("Kuba must have helped at last week's bingo")
next_bingo = min((e for e in bingo if e["startsAt"] > "2026-12-06"), key=lambda e: e["startsAt"])
if any(s["eventId"] == next_bingo["id"] and s["userId"] in {halina["id"], kuba["id"]} for s in signups):
    err("Halina and Kuba sign up for next bingo live, not in the seed")

if errors:
    print("\n".join(f"✗ {e}" for e in errors))
    sys.exit(1)

seniors = sum(p["isSenior"] for p in profiles)
helpers = sum(p["canHelp"] for p in profiles)
print(
    f"✓ seed-data OK: {len(profiles)} profiles ({seniors} seniors, {helpers} can help), {len(orgs)} orgs, "
    f"{len(events)} events, {sum(a['status'] == 'open' for a in anns)} open announcements, "
    f"{sum(c['status'] == 'done' for c in conns)} finished helps ({len(thanks)} thanks), {len(proposals)} proposals, "
    f"{len(support)} support resources. Kuba–Halina {d * 1000:.0f} m, library–Halina {d_lib * 1000:.0f} m."
)
