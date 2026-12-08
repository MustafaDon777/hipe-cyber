import json
import re
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit

import requests
import yaml
from icalendar import Calendar

from validation import Rejected, host_matches, safe_url

ONLINE_RE = re.compile(r"\b(virtual|online|webinar|webcast|livestream)\b", re.I)
HYBRID_RE = re.compile(r"\bhybrid\b", re.I)


class SourceError(Exception):
    pass


def make_session(settings):
    s = requests.Session()
    s.headers.update({"User-Agent": settings["user_agent"], "Accept": "*/*"})
    s.max_redirects = 5
    return s


def fetch(session, source, settings, params=None, accept=None):
    url = safe_url(source["url"], source["feed_hosts"])
    headers = {"Accept": accept} if accept else {}
    try:
        with session.get(url, params=params, headers=headers, timeout=settings["timeout_seconds"], stream=True) as r:
            final_host = urlsplit(r.url).hostname or ""
            if urlsplit(r.url).scheme != "https" or not host_matches(final_host, source["feed_hosts"]):
                raise SourceError(f"redirected to unapproved location {r.url}")
            if r.status_code != 200:
                raise SourceError(f"HTTP {r.status_code}")
            limit = settings["max_feed_bytes"]
            chunks, size = [], 0
            for chunk in r.iter_content(65536):
                size += len(chunk)
                if size > limit:
                    raise SourceError("feed larger than max_feed_bytes")
                chunks.append(chunk)
            return b"".join(chunks)
    except requests.RequestException as exc:
        raise SourceError(f"network error: {exc.__class__.__name__}") from exc


def guess_format(*texts):
    joined = " ".join(t for t in texts if t)
    if HYBRID_RE.search(joined):
        return "Hybrid"
    if ONLINE_RE.search(joined):
        return "Online"
    return "Unknown"


def collect_owasp_yaml(session, source, settings):
    body = fetch(session, source, settings)
    try:
        data = yaml.safe_load(body)
    except yaml.YAMLError as exc:
        raise SourceError("invalid YAML") from exc
    if not isinstance(data, list):
        raise SourceError("unexpected YAML structure")
    out = []
    for group in data:
        category = str(group.get("category", "")).strip()
        organizer = "OWASP Foundation" if category in ("Global", "AppSec Days") else "OWASP partner event"
        for ev in group.get("events") or []:
            name = ev.get("name")
            text = ev.get("optional-text") or ""
            out.append({
                "title": name,
                "organizer": organizer,
                "description": text,
                "start": ev.get("start-date"),
                "date_text": ev.get("dates"),
                "url": ev.get("url"),
                "format": guess_format(name, text),
                "category": source.get("default_category"),
            })
    return out


def collect_rss(session, source, settings):
    body = fetch(session, source, settings, accept="application/rss+xml, application/xml")
    try:
        root = ET.fromstring(body)
    except ET.ParseError as exc:
        raise SourceError("invalid RSS XML") from exc
    items = root.findall("./channel/item")
    if not items and root.tag != "rss":
        raise SourceError("not an RSS 2.0 feed")
    include = [k.lower() for k in source.get("include_keywords", [])]
    exclude = [k.lower() for k in source.get("exclude_keywords", [])]
    out = []
    for item in items:
        title = (item.findtext("title") or "").strip()
        desc = item.findtext("description") or ""
        haystack = f" {title} {re.sub(r'<[^>]+>', ' ', desc)} ".lower()
        if include and not any(k in haystack for k in include):
            continue
        if any(k in haystack for k in exclude):
            continue
        raw_date = item.findtext(source.get("date_field", "pubDate"))
        try:
            start = parsedate_to_datetime(raw_date) if raw_date else None
        except (TypeError, ValueError):
            start = None
        out.append({
            "title": title,
            "organizer": source["name"],
            "description": desc,
            "start": start,
            "url": (item.findtext("link") or "").strip(),
            "format": guess_format(title, desc),
            "category": source.get("default_category"),
        })
    return out


LINK_RE = re.compile(r"https://[^\s<>\"')]+")


def first_link(text, hosts):
    for m in LINK_RE.finditer(text or ""):
        link = m.group(0).rstrip(".,;")
        host = link.split("/")[2].lower()
        if any(host == h or host.endswith("." + h) for h in hosts):
            return link
    return ""


def collect_ical(session, source, settings):
    body = fetch(session, source, settings, accept="text/calendar")
    try:
        cal = Calendar.from_ical(body)
    except ValueError as exc:
        raise SourceError("invalid iCalendar data") from exc
    require_confirmed = source.get("require_confirmed_status", False)
    include = [k.lower() for k in source.get("include_keywords", [])]
    exclude = [k.lower() for k in source.get("exclude_keywords", [])]
    out = []
    for comp in cal.walk("VEVENT"):
        status = str(comp.get("STATUS", "")).upper()
        if status == "CANCELLED" or (require_confirmed and status != "CONFIRMED"):
            continue
        if str(comp.get("CLASS", "PUBLIC")).upper() in ("PRIVATE", "CONFIDENTIAL"):
            continue
        if comp.get("RRULE"):
            continue
        start = comp.decoded("DTSTART") if comp.get("DTSTART") else None
        end = comp.decoded("DTEND") if comp.get("DTEND") else None
        if isinstance(end, date) and not isinstance(end, datetime):
            end = end - timedelta(days=1)
        title = str(comp.get("SUMMARY", ""))
        desc = str(comp.get("DESCRIPTION", ""))
        loc = str(comp.get("LOCATION", "")) or None
        haystack = f" {title} {re.sub(r'<[^>]+>', ' ', desc)} ".lower()
        if include and not any(k in haystack for k in include):
            continue
        if any(k in haystack for k in exclude):
            continue
        url = str(comp.get("URL", "")).strip()
        if not url and source.get("url_from_text"):
            url = first_link(f"{desc} {loc or ''}", source.get("link_hosts", []))
        out.append({
            "title": title,
            "organizer": source.get("organizer") or source["name"],
            "description": desc,
            "start": start,
            "end": end,
            "location": loc,
            "url": url,
            "status": status,
            "format": guess_format(title, loc or ""),
            "category": source.get("default_category"),
        })
    return out


def collect_ctftime(session, source, settings):
    now = datetime.now(timezone.utc)
    params = {
        "limit": 100,
        "start": int(now.timestamp()),
        "finish": int((now + timedelta(days=settings["window_days"])).timestamp()),
    }
    body = fetch(session, source, settings, params=params, accept="application/json")
    try:
        data = json.loads(body)
    except ValueError as exc:
        raise SourceError("invalid JSON") from exc
    if not isinstance(data, list):
        raise SourceError("unexpected JSON structure")
    out = []
    for ev in data:
        if str(ev.get("restrictions", "")).lower() != "open":
            continue
        orgs = [o.get("name") for o in ev.get("organizers") or [] if o.get("name")]
        onsite = bool(ev.get("onsite"))
        link = ev.get("url") if str(ev.get("url", "")).startswith("https://") else ev.get("ctftime_url")
        out.append({
            "title": ev.get("title"),
            "organizer": ", ".join(orgs),
            "description": ev.get("description"),
            "start": ev.get("start"),
            "end": ev.get("finish"),
            "location": ev.get("location") if onsite else None,
            "url": link,
            "format": "In person" if onsite else "Online",
            "category": f"CTF ({ev.get('format')})" if ev.get("format") else source.get("default_category"),
        })
    return out


COLLECTORS = {
    "owasp_yaml": collect_owasp_yaml,
    "rss": collect_rss,
    "ical": collect_ical,
    "ctftime": collect_ctftime,
}


def check_link(session, url, settings, cache):
    if url not in cache:
        cache[url] = probe_link(session, url, settings)
    ok, reason = cache[url]
    if not ok:
        raise Rejected(reason)


def probe_link(session, url, settings):
    ok, reason = True, None
    try:
        with session.get(url, timeout=settings["timeout_seconds"], stream=True, allow_redirects=True) as r:
            if r.status_code in (404, 410):
                ok, reason = False, f"link returns HTTP {r.status_code}"
            elif urlsplit(r.url).scheme != "https":
                ok, reason = False, "link redirects to non-https page"
    except requests.exceptions.SSLError:
        ok, reason = False, "link has an invalid TLS certificate"
    except requests.exceptions.ConnectionError:
        ok, reason = False, "link host unreachable"
    except requests.RequestException:
        ok, reason = True, None
    return ok, reason
