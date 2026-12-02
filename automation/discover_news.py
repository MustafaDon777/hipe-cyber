import argparse
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

from collectors import SourceError, fetch, make_session
from discover_events import write_atomic
from validation import Rejected, clean_text, dedupe_url_key, safe_url

HERE = Path(__file__).resolve().parent
SCHEMA_VERSION = 1
ATOM = "{http://www.w3.org/2005/Atom}"


def parse_date(text):
    if not text:
        return None
    text = text.strip()
    try:
        dt = parsedate_to_datetime(text)
    except (TypeError, ValueError):
        try:
            dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError:
            return None
    if dt.tzinfo is None:
        return None
    return dt.astimezone(timezone.utc)


def parse_feed(body):
    try:
        root = ET.fromstring(body)
    except ET.ParseError as exc:
        raise SourceError("invalid XML") from exc
    items = []
    if root.tag == "rss":
        for it in root.findall("./channel/item"):
            items.append({
                "title": it.findtext("title"),
                "url": (it.findtext("link") or "").strip(),
                "published": it.findtext("pubDate"),
                "summary": it.findtext("description"),
            })
    elif root.tag == f"{ATOM}feed":
        for it in root.findall(f"{ATOM}entry"):
            link = it.find(f"{ATOM}link[@rel='alternate']")
            if link is None:
                link = it.find(f"{ATOM}link")
            items.append({
                "title": it.findtext(f"{ATOM}title"),
                "url": link.get("href", "") if link is not None else "",
                "published": it.findtext(f"{ATOM}published") or it.findtext(f"{ATOM}updated"),
                "summary": it.findtext(f"{ATOM}summary"),
            })
    else:
        raise SourceError("not an RSS or Atom feed")
    return items


def normalize_item(raw, source, settings, now):
    title = clean_text(raw.get("title"))
    if source.get("strip_title_suffix"):
        title = re.sub(source["strip_title_suffix"], "", title).strip()
    if len(title) < 8 or len(title) > 250:
        raise Rejected("bad title")
    lower = f" {title.lower()} "
    for w in settings["blocked_title_words"] + source.get("exclude_title_words", []):
        if re.search(rf"(?<!\w){re.escape(w.lower())}(?!\w)", lower):
            raise Rejected("blocked title word")
    url = safe_url(raw.get("url"), source["link_hosts"])
    published = parse_date(raw.get("published"))
    if not published:
        raise Rejected("missing or invalid date")
    if published > now + timedelta(hours=12):
        raise Rejected("date in the future")
    if published < now - timedelta(days=settings["max_age_days"]):
        raise Rejected("too old")
    summary = clean_text(raw.get("summary"), settings["summary_chars"])
    if summary.lower().startswith(title.lower()[:40]):
        summary = ""
    return {
        "id": hashlib.sha256(dedupe_url_key(url).encode()).hexdigest()[:16],
        "title": title,
        "summary": summary or None,
        "url": url,
        "published": published.replace(microsecond=0).isoformat(),
        "source_id": source["id"],
        "source_name": source["name"],
        "source_homepage": source.get("homepage"),
        "kind": source.get("kind", "News"),
    }


def title_key(item):
    return re.sub(r"[^a-z0-9]+", " ", item["title"].lower()).strip()


def run(cfg, only=None, verbose=False):
    settings = cfg["settings"]
    now = datetime.now(timezone.utc)
    session = make_session(settings)
    out_path = (HERE / settings["output"]).resolve()
    try:
        previous = json.loads(out_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        previous = {"items": [], "sources": []}

    items, report = [], []
    for source in cfg["sources"]:
        if only and source["id"] != only:
            continue
        if not source.get("enabled") and source["id"] != only:
            report.append({"id": source["id"], "name": source["name"], "status": "disabled", "accepted": 0})
            continue
        reasons = Counter()
        accepted = []
        try:
            raws = parse_feed(fetch(session, source, settings, accept="application/rss+xml, application/atom+xml, application/xml"))
            status = "ok"
        except (SourceError, Rejected) as exc:
            raws, status = None, f"failed: {exc}"

        if raws is None:
            for old in previous.get("items", []):
                if old.get("source_id") == source["id"] and parse_date(old["published"]) >= now - timedelta(days=settings["max_age_days"]):
                    accepted.append(old)
            status += f" (kept {len(accepted)} previous)"
        else:
            for raw in raws:
                try:
                    accepted.append(normalize_item(raw, source, settings, now))
                except Rejected as exc:
                    reasons[str(exc)] += 1
                    if verbose:
                        print(f"  reject [{source['id']}] {clean_text(raw.get('title'))[:60]!r}: {exc}")
            accepted.sort(key=lambda x: x["published"], reverse=True)
            accepted = accepted[: settings["max_per_source"]]

        items.extend(accepted)
        report.append({"id": source["id"], "name": source["name"], "status": status, "candidates": None if raws is None else len(raws), "accepted": len(accepted), "rejected": dict(reasons)})

    items.sort(key=lambda x: x["published"], reverse=True)
    seen_url, seen_title, unique = set(), set(), []
    for it in items:
        u, t = dedupe_url_key(it["url"]), title_key(it)
        if u in seen_url or t in seen_title:
            continue
        seen_url.add(u)
        seen_title.add(t)
        unique.append(it)
    return unique[: settings["max_total"]], report, out_path, previous


def main():
    ap = argparse.ArgumentParser(description="Collect cybersecurity headlines from approved feeds")
    ap.add_argument("--config", default=str(HERE / "news_sources.json"))
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--only", help="run a single source id, even if disabled (implies --dry-run)")
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()

    with open(args.config, encoding="utf-8") as f:
        cfg = json.load(f)
    items, report, out_path, previous = run(cfg, only=args.only, verbose=args.verbose)

    print(f"{'source':<20}{'status':<48}{'found':>7}{'kept':>6}")
    for r in report:
        found = "" if r.get("candidates") is None else r["candidates"]
        print(f"{r['id']:<20}{r['status'][:47]:<48}{found:>7}{r['accepted']:>6}")
        for reason, n in sorted(r.get("rejected", {}).items(), key=lambda x: -x[1]):
            print(f"{'':<22}- {n} x {reason}")
    print(f"\n{len(items)} headlines after dedupe")
    for it in items[:15]:
        print(f"  {it['published'][:16]}  {it['source_name'][:16]:<17} {it['title'][:70]}")

    enabled = [r for r in report if r["status"] != "disabled"]
    if enabled and all(r["status"].startswith("failed") for r in enabled):
        print("\nEvery enabled source failed. Output left unchanged.", file=sys.stderr)
        sys.exit(1)
    if args.dry_run or args.only:
        print("\nDry run: nothing written.")
        return

    public_report = [{"id": r["id"], "name": r["name"], "ok": r["status"] == "ok", "items": r["accepted"]} for r in report if r["status"] != "disabled"]
    if previous.get("items") == items and previous.get("sources") == public_report:
        print(f"\nNo changes. {out_path} left as is.")
        return
    write_atomic(out_path, {
        "schema_version": SCHEMA_VERSION,
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "sources": public_report,
        "items": items,
    })
    print(f"\nWrote {len(items)} headlines to {out_path}")


if __name__ == "__main__":
    main()
