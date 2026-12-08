import argparse
import json
import re
import sys
from datetime import date, datetime, timezone
from pathlib import Path

import requests

from discover_events import write_atomic
from validation import Rejected, clean_text

HERE = Path(__file__).resolve().parent
OUTPUT = (HERE / "../client/src/data/generatedNycJobs.json").resolve()
API = "https://data.cityofnewyork.us/resource/kpav-sd4t.json"
JOBS_SITE = "https://cityjobs.nyc.gov/jobs"
SCHEMA_VERSION = 1
MAX_ITEMS = 40
NO_DEADLINE_MAX_AGE_DAYS = 60
USER_AGENT = "HIPE-Cyber-Opportunities/1.0 (+https://hipe-cyber.vercel.app)"

SECURITY = re.compile(r"\b(cyber\w*|information security|infosec|information assurance|network security|security (analyst|engineer|architect|specialist|operations|compliance)|vulnerab\w*|incident response|digital forensic\w*|penetration test\w*|threat (hunt\w*|intel\w*|analy\w*)|identity and access|soc analyst)\b", re.I)
TECH_TITLES = re.compile(r"\b(computer|information technology|network|systems? (analyst|administrator|engineer)|help ?desk|technical support|data|software|developer|cloud)\b", re.I)
STUDENT = re.compile(r"student", re.I)
ENTRY = re.compile(r"entry", re.I)

WHERE = "posting_type = 'External' AND (upper(career_level) like '%STUDENT%' OR upper(career_level) like '%ENTRY%')"


def parse_day(raw):
    raw = (raw or "").strip()
    if not raw:
        return None
    for fmt in ("%Y-%m-%dT%H:%M:%S.%f", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d", "%d-%b-%Y", "%m/%d/%Y"):
        try:
            return datetime.strptime(raw[:26] if "T" in raw else raw, fmt).date()
        except ValueError:
            continue
    return None


def agency_name(raw):
    name = clean_text(raw) or ""
    if not name.isupper():
        return name
    small = {"Of", "And", "For", "The", "On", "In"}
    words = [w.capitalize() for w in name.split()]
    return " ".join(w.lower() if i and w in small else w for i, w in enumerate(words)).replace("Nyc", "NYC")


def pay_text(row):
    try:
        lo = float(row.get("salary_range_from") or 0)
        hi = float(row.get("salary_range_to") or 0)
    except ValueError:
        return None
    if lo <= 0:
        return None
    unit = {"annual": "per year", "hourly": "per hour", "daily": "per day"}.get((row.get("salary_frequency") or "").strip().lower(), "")
    fmt = "${:,.2f}" if lo < 100 else "${:,.0f}"
    rng = fmt.format(lo) if hi <= lo else f"{fmt.format(lo)}–{fmt.format(hi)}"
    return f"{rng} {unit}".strip()


def classify(row):
    title = clean_text(row.get("business_title")) or ""
    civil = clean_text(row.get("civil_service_title")) or ""
    category = clean_text(row.get("job_category")) or ""
    names = f"{title} {civil}"
    if SECURITY.search(names):
        return "security"
    if TECH_TITLES.search(names) and "technology" in category.lower():
        return "tech"
    raise Rejected("not security or IT related")


def normalize(row, today):
    job_id = clean_text(row.get("job_id"))
    title = clean_text(row.get("business_title"))
    if not job_id or not job_id.isdigit():
        raise Rejected("missing job id")
    if not title:
        raise Rejected("missing title")
    if (row.get("posting_type") or "").strip().lower() != "external":
        raise Rejected("internal posting")
    level = row.get("career_level") or ""
    if STUDENT.search(level):
        kind = "Internship"
    elif ENTRY.search(level):
        kind = "Entry-level job"
    else:
        raise Rejected("not student or entry level")
    classify(row)

    deadline = parse_day(row.get("post_until"))
    posted = parse_day(row.get("posting_date")) or parse_day(row.get("posting_updated"))
    if deadline and deadline < today:
        raise Rejected("closed")
    if not deadline and (not posted or (today - posted).days > NO_DEADLINE_MAX_AGE_DAYS):
        raise Rejected("no deadline and not recently posted")

    agency = agency_name(row.get("agency"))
    if not agency:
        raise Rejected("missing agency")
    summary = clean_text(row.get("job_description"), 260) or "See the official posting for duties."
    quals = clean_text(row.get("minimum_qual_requirements"), 220)
    location = clean_text(row.get("work_location"), 80)

    return {
        "id": f"nycjobs-{job_id}",
        "job_id": job_id,
        "title": title.title() if title.isupper() else title,
        "organization": f"{agency} (City of New York)",
        "type": kind,
        "description": summary,
        "eligibility": f"Minimum qualifications: {quals}" if quals else "See the posting for minimum qualifications.",
        "deadline": deadline.isoformat() if deadline else None,
        "deadline_note": f"Search Job ID {job_id} on NYC Jobs to apply." if deadline else f"No close date is posted. Search Job ID {job_id} on NYC Jobs and apply soon.",
        "location": f"{location}, New York, NY" if location and "NY" not in location.upper() else (location or "New York, NY"),
        "pay": pay_text(row),
        "cost": None,
        "url": JOBS_SITE,
        "source": "NYC Jobs",
        "verified_on": today.isoformat(),
    }


def fetch(timeout=30):
    params = {"$where": WHERE, "$limit": 5000, "$order": "posting_date DESC"}
    r = requests.get(API, params=params, timeout=timeout, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    r.raise_for_status()
    data = r.json()
    if not isinstance(data, list):
        raise ValueError("unexpected response")
    return data


def main():
    ap = argparse.ArgumentParser(description="Collect NYC government cybersecurity and IT student and entry-level jobs from NYC Open Data")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    today = datetime.now(timezone.utc).date()
    try:
        rows = fetch()
    except (requests.RequestException, ValueError) as exc:
        print(f"NYC Jobs request failed: {exc}. Output left unchanged.", file=sys.stderr)
        sys.exit(1)

    items, reasons = {}, {}
    for row in rows:
        try:
            opp = normalize(row, today)
        except Rejected as exc:
            reasons[str(exc)] = reasons.get(str(exc), 0) + 1
            continue
        items.setdefault(opp["id"], opp)

    print(f"NYC Jobs: {len(rows)} student/entry-level external postings, {len(items)} kept")
    for reason, n in sorted(reasons.items(), key=lambda x: -x[1]):
        print(f"  - {n} x {reason}")

    opps = sorted(items.values(), key=lambda o: (o["deadline"] or "9999", o["title"]))[:MAX_ITEMS]
    for o in opps[:15]:
        print(f"  {o['deadline'] or 'open':<10}  {o['type']:<16} {o['title'][:50]} | {o['organization'][:40]}")
    if args.dry_run:
        print("Dry run: nothing written.")
        return

    try:
        previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        previous = {}
    comparable = [{k: v for k, v in o.items() if k != "verified_on"} for o in opps]
    old = [{k: v for k, v in o.items() if k != "verified_on"} for o in previous.get("items", [])]
    last = previous.get("retrieved_on")
    fresh = bool(last) and (today - date.fromisoformat(last)).days < 7
    if comparable == old and fresh:
        print("No changes.")
        return
    write_atomic(OUTPUT, {"schema_version": SCHEMA_VERSION, "source": "NYC Jobs (NYC Open Data)", "retrieved_on": today.isoformat(), "items": opps})
    print(f"Wrote {len(opps)} NYC jobs to {OUTPUT}")


if __name__ == "__main__":
    main()
