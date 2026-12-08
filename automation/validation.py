import hashlib
import html
import ipaddress
import re
from datetime import date, datetime, time, timedelta, timezone
from urllib.parse import urlsplit, urlunsplit

FORMATS = {"Online", "In person", "Hybrid", "Unknown"}
BLOCKED_WORDS = re.compile(r"\b(cancel+ed|postponed|rescheduled tba|private meeting|members[- ]only|invitation[- ]only)\b", re.I)
TAG_RE = re.compile(r"<[^>]+>")
SPACE_RE = re.compile(r"\s+")
MAX_TITLE = 200
MAX_DESC = 420


class Rejected(Exception):
    pass


def clean_text(value, limit=None):
    if value is None:
        return ""
    text = html.unescape(TAG_RE.sub(" ", str(value)))
    text = SPACE_RE.sub(" ", text).strip()
    if limit and len(text) > limit:
        cut = text[:limit].rsplit(" ", 1)[0].rstrip(",.;:-")
        text = cut + "…"
    return text


def host_matches(host, allowed):
    if allowed == "*":
        return True
    host = (host or "").lower().rstrip(".")
    return any(host == a or host.endswith("." + a) for a in allowed)


def safe_url(raw, allowed_hosts="*"):
    if not raw or not isinstance(raw, str):
        raise Rejected("missing url")
    raw = raw.strip()
    parts = urlsplit(raw)
    if parts.scheme != "https":
        raise Rejected("url is not https")
    if parts.username or parts.password:
        raise Rejected("url has credentials")
    host = (parts.hostname or "").lower()
    if not host or "." not in host or host == "localhost":
        raise Rejected("url has no public hostname")
    try:
        ipaddress.ip_address(host)
        raise Rejected("url uses a raw ip address")
    except ValueError:
        pass
    if not host_matches(host, allowed_hosts):
        raise Rejected(f"url host {host} not allowed for this source")
    return urlunsplit(("https", parts.netloc.lower(), parts.path or "/", parts.query, ""))


def dedupe_url_key(url):
    p = urlsplit(url)
    host = p.netloc.lower().removeprefix("www.")
    return f"{host}{p.path.rstrip('/').lower()}"


def to_aware(value, tz=timezone.utc):
    if isinstance(value, datetime):
        if value.tzinfo is None:
            raise Rejected("datetime has no timezone")
        return value, False
    if isinstance(value, date):
        return datetime.combine(value, time(0, 0), tzinfo=tz), True
    if isinstance(value, str):
        v = value.strip()
        try:
            if len(v) == 10:
                return datetime.combine(date.fromisoformat(v), time(0, 0), tzinfo=tz), True
            dt = datetime.fromisoformat(v.replace("Z", "+00:00"))
        except ValueError as exc:
            raise Rejected(f"bad date {v!r}") from exc
        return to_aware(dt, tz)
    raise Rejected("missing date")


def normalize(raw, source, now, window_days):
    title = clean_text(raw.get("title"))
    if len(title) < 4:
        raise Rejected("missing title")
    if len(title) > MAX_TITLE:
        raise Rejected("title too long")
    organizer = clean_text(raw.get("organizer"))
    if not organizer:
        raise Rejected("missing organizer")
    description = clean_text(raw.get("description"), MAX_DESC)
    for text in (title, clean_text(raw.get("status"))):
        if BLOCKED_WORDS.search(text):
            raise Rejected("cancelled or restricted")

    url = safe_url(raw.get("url"), source.get("link_hosts", "*"))

    start, all_day = to_aware(raw.get("start"))
    end = None
    if raw.get("end"):
        end, _ = to_aware(raw.get("end"))
        if end < start:
            raise Rejected("end before start")
        if end - start > timedelta(days=31):
            raise Rejected("event longer than 31 days")

    still_on = (end or (start + timedelta(days=1) if all_day else start)) >= now
    if not still_on:
        raise Rejected("event is in the past")
    if start > now + timedelta(days=window_days):
        raise Rejected("event beyond discovery window")

    fmt = raw.get("format") or "Unknown"
    if fmt not in FORMATS:
        fmt = "Unknown"

    start_out = start.date().isoformat() if all_day else start.isoformat()
    end_out = None
    if end:
        end_out = end.date().isoformat() if all_day else end.isoformat()

    key = dedupe_url_key(url)
    event_id = hashlib.sha256(f"{source['id']}|{key}|{start.date().isoformat()}".encode()).hexdigest()[:16]

    return {
        "id": event_id,
        "title": title,
        "organizer": organizer,
        "description": description,
        "start": start_out,
        "end": end_out,
        "all_day": all_day,
        "date_text": clean_text(raw.get("date_text")) or None,
        "location": clean_text(raw.get("location")) or None,
        "format": fmt,
        "category": clean_text(raw.get("category")) or source.get("default_category") or "Cybersecurity",
        "url": url,
        "source_id": source["id"],
        "source_name": source["name"],
        "source_homepage": source.get("homepage"),
        "tag": source.get("tag"),
    }


def title_key(event):
    t = re.sub(r"[^a-z0-9]+", " ", event["title"].lower()).strip()
    return f"{t}|{event['start'][:10]}"


def dedupe(events):
    seen_url, seen_title, out = set(), set(), []
    for e in sorted(events, key=lambda x: (start_dt(x), x["source_id"])):
        u = dedupe_url_key(e["url"]) + "|" + e["start"][:10]
        t = title_key(e)
        if u in seen_url or t in seen_title:
            continue
        seen_url.add(u)
        seen_title.add(t)
        out.append(e)
    return out


def start_dt(event):
    return to_aware(event["start"])[0]


def sort_key(event):
    return (start_dt(event), event["title"].lower())
