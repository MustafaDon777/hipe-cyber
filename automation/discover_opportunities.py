import argparse
import hashlib
import json
import os
import re
import sys
from datetime import date, datetime, timezone
from pathlib import Path

import requests

from discover_events import write_atomic
from validation import Rejected, clean_text, safe_url

HERE = Path(__file__).resolve().parent
OUTPUT = (HERE / "../client/src/data/generatedOpportunities.json").resolve()
API = "https://data.usajobs.gov/api/Search"
SCHEMA_VERSION = 1
MAX_ITEMS = 60
RELEVANT = re.compile(r"\b(cyber\w*|information security|infosec|information assurance|network security|security (analyst|engineer|specialist|operations)|vulnerab\w*|incident response|digital forensic\w*|penetration test\w*|threat (hunt\w*|intel\w*|analy\w*))\b", re.I)

QUERIES = [
    {"label": "Internship", "params": {"HiringPath": "student", "Keyword": "cybersecurity"}},
    {"label": "Internship", "params": {"HiringPath": "student", "JobCategoryCode": "2210"}},
    {"label": "Recent graduate job", "params": {"HiringPath": "graduates", "Keyword": "cybersecurity"}},
    {"label": "Recent graduate job", "params": {"HiringPath": "graduates", "JobCategoryCode": "2210"}},
]

ELIGIBILITY = {
    "Internship": "Open to current students through the federal Pathways Internship program. Check the announcement for citizenship, enrollment and other requirements.",
    "Recent graduate job": "Open to recent graduates through the federal Pathways Recent Graduates program. Check the announcement for the eligibility window and other requirements.",
}


def credentials():
    key = os.environ.get("USAJOBS_API_KEY", "").strip()
    email = os.environ.get("USAJOBS_EMAIL", "").strip()
    if not key or not email:
        return None
    return {"Host": "data.usajobs.gov", "User-Agent": email, "Authorization-Key": key}


def fetch(headers, params, timeout=30):
    query = {"ResultsPerPage": 500, "SortField": "closedate", "SortDirection": "Asc", **params}
    r = requests.get(API, headers=headers, params=query, timeout=timeout)
    if r.status_code == 401:
        raise RuntimeError("USAJOBS rejected the API key or email (HTTP 401)")
    r.raise_for_status()
    data = r.json()
    return data.get("SearchResult", {}).get("SearchResultItems", []) or []


def pay_text(remuneration):
    try:
        p = remuneration[0]
        lo, hi = float(p["MinimumRange"]), float(p["MaximumRange"])
        unit = clean_text(p.get("Description")) or ""
        if lo <= 0:
            return None
        rng = f"${lo:,.0f}" if hi <= lo else f"${lo:,.0f}–${hi:,.0f}"
        return f"{rng} {unit.lower()}".strip()
    except (IndexError, KeyError, TypeError, ValueError):
        return None


def normalize(item, label, today):
    d = item.get("MatchedObjectDescriptor") or {}
    title = clean_text(d.get("PositionTitle"))
    details = (d.get("UserArea") or {}).get("Details") or {}
    summary = clean_text(details.get("JobSummary"), 260)
    if not title:
        raise Rejected("missing title")
    if not RELEVANT.search(f"{title} {summary}"):
        raise Rejected("not security related")
    url = safe_url((d.get("PositionURI") or "").replace(":443", ""), ["usajobs.gov"])
    close = (d.get("ApplicationCloseDate") or "")[:10]
    try:
        deadline = date.fromisoformat(close)
    except ValueError as exc:
        raise Rejected("missing close date") from exc
    if deadline < today:
        raise Rejected("closed")
    org = clean_text(d.get("OrganizationName"))
    dept = clean_text(d.get("DepartmentName"))
    if not org:
        raise Rejected("missing organization")
    return {
        "id": "usajobs-" + (clean_text(d.get("PositionID")) or hashlib.sha256(url.encode()).hexdigest()[:12]),
        "title": title,
        "organization": org if not dept or dept == org else f"{org} ({dept})",
        "type": label,
        "description": summary or "See the official announcement for duties and qualifications.",
        "eligibility": ELIGIBILITY[label],
        "deadline": deadline.isoformat(),
        "deadline_note": "Closes 11:59pm Eastern unless the announcement says otherwise. Some postings close early once they get enough applicants.",
        "location": clean_text(d.get("PositionLocationDisplay"), 80) or "See announcement",
        "pay": pay_text(d.get("PositionRemuneration")),
        "cost": None,
        "url": url,
        "source": "USAJOBS",
        "verified_on": today.isoformat(),
    }


def main():
    ap = argparse.ArgumentParser(description="Collect federal cybersecurity internships and recent graduate jobs from USAJOBS")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()

    headers = credentials()
    if not headers:
        print("USAJOBS_API_KEY and USAJOBS_EMAIL are not set. Skipping USAJOBS.")
        return

    today = datetime.now(timezone.utc).date()
    found, failures, items, reasons = 0, 0, {}, {}
    for q in QUERIES:
        try:
            results = fetch(headers, q["params"])
        except (requests.RequestException, RuntimeError, ValueError) as exc:
            failures += 1
            print(f"query {q['params']} failed: {exc}")
            continue
        found += len(results)
        for r in results:
            try:
                opp = normalize(r, q["label"], today)
            except Rejected as exc:
                reasons[str(exc)] = reasons.get(str(exc), 0) + 1
                continue
            items.setdefault(opp["url"], opp)

    print(f"USAJOBS: {found} results, {len(items)} kept")
    for reason, n in sorted(reasons.items(), key=lambda x: -x[1]):
        print(f"  - {n} x {reason}")
    if failures == len(QUERIES):
        print("Every USAJOBS query failed. Output left unchanged.", file=sys.stderr)
        sys.exit(1)

    opps = sorted(items.values(), key=lambda o: (o["deadline"], o["title"]))[:MAX_ITEMS]
    for o in opps[:15]:
        print(f"  {o['deadline']}  {o['type']:<20} {o['title'][:55]} | {o['organization'][:35]}")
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
    write_atomic(OUTPUT, {"schema_version": SCHEMA_VERSION, "source": "USAJOBS", "retrieved_on": today.isoformat(), "items": opps})
    print(f"Wrote {len(opps)} opportunities to {OUTPUT}")


if __name__ == "__main__":
    main()
