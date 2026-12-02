import argparse
import json
import os
import sys
import tempfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from collectors import COLLECTORS, SourceError, check_link, make_session
from validation import Rejected, dedupe, normalize, sort_key

HERE = Path(__file__).resolve().parent
SCHEMA_VERSION = 1


def load_config(path):
    with open(path, encoding="utf-8") as f:
        cfg = json.load(f)
    ids = [s["id"] for s in cfg["sources"]]
    if len(ids) != len(set(ids)):
        raise SystemExit("sources.json has duplicate source ids")
    for s in cfg["sources"]:
        if s["type"] not in COLLECTORS:
            raise SystemExit(f"unknown source type {s['type']} for {s['id']}")
        if not s.get("feed_hosts"):
            raise SystemExit(f"source {s['id']} needs feed_hosts")
    return cfg


def load_previous(path):
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        if data.get("schema_version") == SCHEMA_VERSION:
            return data
    except (OSError, ValueError):
        pass
    return {"events": [], "sources": []}


def revalidate(event, source, now, window_days):
    raw = dict(event)
    raw["start"] = event["start"]
    raw["end"] = event.get("end")
    return normalize(raw, source, now, window_days)


def run(cfg, check_links=True, verbose=False):
    settings = cfg["settings"]
    now = datetime.now(timezone.utc)
    session = make_session(settings)
    out_path = (HERE / settings["output"]).resolve()
    previous = load_previous(out_path)
    link_cache = {}
    all_events, report = [], []

    for source in cfg["sources"]:
        if not source.get("enabled"):
            report.append({"id": source["id"], "name": source["name"], "status": "disabled", "accepted": 0})
            continue
        reasons = Counter()
        accepted = []
        try:
            raws = COLLECTORS[source["type"]](session, source, settings)
            status = "ok"
        except (SourceError, Rejected) as exc:
            status = f"failed: {exc}"
            raws = None

        if raws is None:
            kept = 0
            for e in previous.get("events", []):
                if e.get("source_id") != source["id"]:
                    continue
                try:
                    accepted.append(revalidate(e, source, now, settings["window_days"]))
                    kept += 1
                except Rejected:
                    pass
            status += f" (kept {kept} previous)"
        else:
            for raw in raws:
                try:
                    ev = normalize(raw, source, now, settings["window_days"])
                    if check_links:
                        check_link(session, ev["url"], settings, link_cache)
                    accepted.append(ev)
                except Rejected as exc:
                    reasons[str(exc)] += 1
                    if verbose:
                        print(f"  reject [{source['id']}] {str(raw.get('title'))[:60]!r}: {exc}")

        all_events.extend(accepted)
        report.append({
            "id": source["id"],
            "name": source["name"],
            "status": status,
            "candidates": len(raws) if raws is not None else None,
            "accepted": len(accepted),
            "rejected": dict(reasons),
        })

    events = sorted(dedupe(all_events), key=sort_key)
    return events, report, out_path, previous


def write_atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser(description="Discover cybersecurity events from approved sources")
    ap.add_argument("--config", default=str(HERE / "sources.json"))
    ap.add_argument("--dry-run", action="store_true", help="print results without writing the output file")
    ap.add_argument("--no-link-check", action="store_true", help="skip checking that event links resolve")
    ap.add_argument("--verbose", action="store_true", help="print every rejected entry and why")
    args = ap.parse_args()

    cfg = load_config(args.config)
    check = cfg["settings"].get("check_links", True) and not args.no_link_check
    events, report, out_path, previous = run(cfg, check_links=check, verbose=args.verbose)

    print(f"{'source':<20}{'status':<48}{'found':>7}{'kept':>6}")
    for r in report:
        found = "" if r.get("candidates") is None else r["candidates"]
        print(f"{r['id']:<20}{r['status'][:47]:<48}{found:>7}{r['accepted']:>6}")
        for reason, n in sorted(r.get("rejected", {}).items(), key=lambda x: -x[1]):
            print(f"{'':<22}- {n} x {reason}")
    print(f"\n{len(events)} events after validation and dedupe")
    for e in events:
        print(f"  {e['start'][:16]:<17} {e['format']:<9} {e['title'][:70]}")

    enabled = [r for r in report if r["status"] != "disabled"]
    if enabled and all(r["status"].startswith("failed") for r in enabled):
        print("\nEvery enabled source failed. Output left unchanged.", file=sys.stderr)
        sys.exit(1)

    if args.dry_run:
        print("\nDry run: nothing written.")
        return

    public_report = [{"id": r["id"], "name": r["name"], "ok": r["status"] == "ok", "events": r["accepted"]} for r in report if r["status"] != "disabled"]
    if previous.get("events") == events and previous.get("sources") == public_report:
        print(f"\nNo changes. {out_path} left as is.")
        return

    write_atomic(out_path, {
        "schema_version": SCHEMA_VERSION,
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "sources": public_report,
        "events": events,
    })
    print(f"\nWrote {len(events)} events to {out_path}")


if __name__ == "__main__":
    main()
