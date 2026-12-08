import json
import unittest
from pathlib import Path
from datetime import datetime, timedelta, timezone
from unittest import mock

import collectors
import discover_nyc_jobs as nyc
from validation import Rejected, dedupe, normalize, safe_url

NOW = datetime.now(timezone.utc)
SOURCE = {"id": "t", "name": "Test Org", "link_hosts": "*", "feed_hosts": ["example.org"], "url": "https://example.org/feed", "default_category": "Cybersecurity"}
SETTINGS = {"timeout_seconds": 5, "max_feed_bytes": 100000, "window_days": 365, "user_agent": "test"}


def raw(**kw):
    base = {"title": "Intro to Threat Hunting", "organizer": "Test Org", "start": (NOW + timedelta(days=10)).isoformat(), "url": "https://example.org/e/1"}
    base.update(kw)
    return base


class UrlTests(unittest.TestCase):
    def test_rejects_http(self):
        with self.assertRaises(Rejected):
            safe_url("http://example.org/x")

    def test_rejects_credentials(self):
        with self.assertRaises(Rejected):
            safe_url("https://user:pw@example.org/x")

    def test_rejects_ip_and_localhost(self):
        for u in ("https://10.0.0.1/x", "https://localhost/x", "https://[::1]/x"):
            with self.assertRaises(Rejected):
                safe_url(u)

    def test_host_allowlist(self):
        self.assertTrue(safe_url("https://www.nist.gov/a", ["nist.gov"]))
        with self.assertRaises(Rejected):
            safe_url("https://nist.gov.evil.com/a", ["nist.gov"])

    def test_strips_fragment(self):
        self.assertEqual(safe_url("https://Example.org/a#frag"), "https://example.org/a")


class NormalizeTests(unittest.TestCase):
    def test_accepts_valid(self):
        e = normalize(raw(), SOURCE, NOW, 365)
        self.assertEqual(e["organizer"], "Test Org")
        self.assertEqual(e["format"], "Unknown")

    def test_rejects_past(self):
        with self.assertRaises(Rejected):
            normalize(raw(start=(NOW - timedelta(days=2)).isoformat()), SOURCE, NOW, 365)

    def test_all_day_today_still_listed(self):
        e = normalize(raw(start=NOW.date().isoformat()), SOURCE, NOW, 365)
        self.assertTrue(e["all_day"])

    def test_rejects_beyond_window(self):
        with self.assertRaises(Rejected):
            normalize(raw(start=(NOW + timedelta(days=400)).isoformat()), SOURCE, NOW, 365)

    def test_rejects_naive_datetime(self):
        with self.assertRaises(Rejected):
            normalize(raw(start=datetime(2030, 1, 1, 12, 0)), SOURCE, NOW, 9999)

    def test_rejects_cancelled_title(self):
        with self.assertRaises(Rejected):
            normalize(raw(title="CANCELLED: Intro to Threat Hunting"), SOURCE, NOW, 365)

    def test_rejects_missing_organizer(self):
        with self.assertRaises(Rejected):
            normalize(raw(organizer=" "), SOURCE, NOW, 365)

    def test_rejects_members_only(self):
        with self.assertRaises(Rejected):
            normalize(raw(title="Members-only board meeting"), SOURCE, NOW, 365)

    def test_strips_html_and_truncates(self):
        e = normalize(raw(description="<p>Hello <b>world</b></p> " + "word " * 200), SOURCE, NOW, 365)
        self.assertNotIn("<", e["description"])
        self.assertLessEqual(len(e["description"]), 421)

    def test_bad_format_becomes_unknown(self):
        self.assertEqual(normalize(raw(format="Metaverse"), SOURCE, NOW, 365)["format"], "Unknown")


class DedupeTests(unittest.TestCase):
    def test_same_url_same_day(self):
        a = normalize(raw(), SOURCE, NOW, 365)
        b = normalize(raw(url="https://www.example.org/e/1/"), dict(SOURCE, id="u"), NOW, 365)
        self.assertEqual(len(dedupe([a, b])), 1)

    def test_same_title_same_day(self):
        a = normalize(raw(), SOURCE, NOW, 365)
        b = normalize(raw(title="Intro to threat-hunting!", url="https://other.org/x"), SOURCE, NOW, 365)
        self.assertEqual(len(dedupe([a, b])), 1)

    def test_different_events_kept(self):
        a = normalize(raw(), SOURCE, NOW, 365)
        b = normalize(raw(title="Cloud IAM Workshop", url="https://example.org/e/2"), SOURCE, NOW, 365)
        self.assertEqual(len(dedupe([a, b])), 2)


def future_rfc822(days):
    from email.utils import format_datetime
    return format_datetime(NOW + timedelta(days=days))


RSS = f"""<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>Events</title>
<item><title>NICE Webinar: Breaking Into Cybersecurity</title><link>https://www.nist.gov/news-events/events/a</link><description>&lt;p&gt;Webinar for students&lt;/p&gt;</description><pubDate>{future_rfc822(5)}</pubDate></item>
<item><title>Mass Metrology Seminar</title><link>https://www.nist.gov/news-events/events/b</link><description>OWM class</description><pubDate>{future_rfc822(6)}</pubDate></item>
<item><title>Lab Open House</title><link>https://www.nist.gov/news-events/events/c</link><description>Tours</description><pubDate>{future_rfc822(7)}</pubDate></item>
</channel></rss>""".encode()

ICS = f"""BEGIN:VCALENDAR
VERSION:2.0
PRODID:test
BEGIN:VEVENT
UID:1
SUMMARY:Blue Team Workshop
DTSTART:{(NOW + timedelta(days=3)).strftime('%Y%m%dT%H%M%SZ')}
DTEND:{(NOW + timedelta(days=3, hours=2)).strftime('%Y%m%dT%H%M%SZ')}
URL:https://example.org/blue
LOCATION:Online
STATUS:CONFIRMED
END:VEVENT
BEGIN:VEVENT
UID:2
SUMMARY:Cancelled thing
DTSTART:{(NOW + timedelta(days=4)).strftime('%Y%m%dT%H%M%SZ')}
URL:https://example.org/c
STATUS:CANCELLED
END:VEVENT
BEGIN:VEVENT
UID:3
SUMMARY:Board meeting
DTSTART:{(NOW + timedelta(days=4)).strftime('%Y%m%dT%H%M%SZ')}
URL:https://example.org/d
CLASS:PRIVATE
END:VEVENT
END:VCALENDAR
""".replace("\n", "\r\n").encode()

YAML = f"""
- category: Global
  events:
    - name: OWASP Global AppSec Test - Virtual
      start-date: {(NOW + timedelta(days=20)).date().isoformat()}
      dates: Soon
      url: https://owasp.glueup.com/event/test/
    - name: No URL Event
      start-date: {(NOW + timedelta(days=20)).date().isoformat()}
- category: Partner
  events:
    - name: Partner Con
      start-date: {(NOW + timedelta(days=30)).date().isoformat()}
      url: https://partnercon.example/
""".encode()


class CollectorTests(unittest.TestCase):
    def run_collector(self, fn, body, source):
        with mock.patch.object(collectors, "fetch", return_value=body):
            raws = fn(None, source, SETTINGS)
        out = []
        for r in raws:
            try:
                out.append(normalize(r, source, NOW, 365))
            except Rejected:
                pass
        return raws, out

    def test_rss_keyword_filter(self):
        src = dict(SOURCE, name="NIST", include_keywords=["cyber", "nice "], exclude_keywords=["metrology", "owm "], link_hosts=["nist.gov"])
        raws, out = self.run_collector(collectors.collect_rss, RSS, src)
        self.assertEqual(len(raws), 1)
        self.assertEqual(out[0]["format"], "Online")

    def test_ical(self):
        raws, out = self.run_collector(collectors.collect_ical, ICS, SOURCE)
        self.assertEqual([e["title"] for e in out], ["Blue Team Workshop"])
        self.assertEqual(out[0]["format"], "Online")

    def test_ical_keyword_filter_and_tag(self):
        src = dict(SOURCE, include_keywords=["cyber", "ctf"], exclude_keywords=["social security"], tag="CUNY")
        body = f"""BEGIN:VCALENDAR
VERSION:2.0
PRODID:test
BEGIN:VEVENT
UID:a
SUMMARY:Cybersecurity Club CTF Night
DTSTART:{(NOW + timedelta(days=5)).strftime('%Y%m%dT%H%M%SZ')}
URL:https://example.org/ctf
CLASS:PUBLIC
END:VEVENT
BEGIN:VEVENT
UID:b
SUMMARY:Chair Meditation
DTSTART:{(NOW + timedelta(days=5)).strftime('%Y%m%dT%H%M%SZ')}
URL:https://example.org/med
END:VEVENT
BEGIN:VEVENT
UID:c
SUMMARY:Social Security Benefits Workshop for Cyber Seniors
DTSTART:{(NOW + timedelta(days=6)).strftime('%Y%m%dT%H%M%SZ')}
URL:https://example.org/ss
END:VEVENT
END:VCALENDAR
""".replace("\n", "\r\n").encode()
        raws, out = self.run_collector(collectors.collect_ical, body, src)
        self.assertEqual([e["title"] for e in out], ["Cybersecurity Club CTF Night"])
        self.assertEqual(out[0]["tag"], "CUNY")

    def test_ical_link_from_description(self):
        src = dict(SOURCE, link_hosts=["luma.com"], url_from_text=True, tag="NYC")
        start = (NOW + timedelta(days=5)).strftime('%Y%m%dT%H%M%SZ')
        body = f"""BEGIN:VCALENDAR
VERSION:2.0
PRODID:test
BEGIN:VEVENT
UID:a
SUMMARY:AppSec Night
DTSTART:{start}
DESCRIPTION:Get up-to-date information at: https://luma.com/abc123\\n\\nHosted by OWASP NYC
END:VEVENT
BEGIN:VEVENT
UID:b
SUMMARY:No Link Here
DTSTART:{start}
DESCRIPTION:See https://evil.example.com/x
END:VEVENT
END:VCALENDAR
""".replace("\n", "\r\n").encode()
        raws, out = self.run_collector(collectors.collect_ical, body, src)
        self.assertEqual([e["url"] for e in out], ["https://luma.com/abc123"])

    def test_owasp_yaml(self):
        raws, out = self.run_collector(collectors.collect_owasp_yaml, YAML, SOURCE)
        self.assertEqual(len(raws), 3)
        self.assertEqual(len(out), 2)
        self.assertEqual(out[0]["organizer"], "OWASP Foundation")
        self.assertEqual(out[0]["format"], "Online")
        self.assertEqual(out[1]["organizer"], "OWASP partner event")

    def test_bad_yaml_raises(self):
        with mock.patch.object(collectors, "fetch", return_value=b"{not: [valid"):
            with self.assertRaises(collectors.SourceError):
                collectors.collect_owasp_yaml(None, SOURCE, SETTINGS)


NEWS_SETTINGS = {"max_age_days": 10, "summary_chars": 120, "blocked_title_words": ["porn", "webinar:"]}
NEWS_SOURCE = {"id": "n", "name": "News Site", "link_hosts": ["news.example"], "feed_hosts": ["news.example"], "url": "https://news.example/feed", "exclude_title_words": ["stormcast"], "strip_title_suffix": json.load(open(Path(__file__).with_name("news_sources.json")))["sources"][4]["strip_title_suffix"]}


def news_raw(**kw):
    from email.utils import format_datetime
    base = {"title": "Ransomware gang hits hospital network", "url": "https://news.example/a", "published": format_datetime(NOW - timedelta(hours=3)), "summary": "<p>Short summary here.</p>"}
    base.update(kw)
    return base


class NewsTests(unittest.TestCase):
    def setUp(self):
        import discover_news
        self.dn = discover_news

    def test_accepts_recent(self):
        item = self.dn.normalize_item(news_raw(), NEWS_SOURCE, NEWS_SETTINGS, NOW)
        self.assertEqual(item["summary"], "Short summary here.")

    def test_rejects_old(self):
        from email.utils import format_datetime
        with self.assertRaises(Rejected):
            self.dn.normalize_item(news_raw(published=format_datetime(NOW - timedelta(days=30))), NEWS_SOURCE, NEWS_SETTINGS, NOW)

    def test_rejects_wrong_host(self):
        with self.assertRaises(Rejected):
            self.dn.normalize_item(news_raw(url="https://evil.example/a"), NEWS_SOURCE, NEWS_SETTINGS, NOW)

    def test_blocked_words_whole_word_only(self):
        with self.assertRaises(Rejected):
            self.dn.normalize_item(news_raw(title="Old domain now serves porn ads"), NEWS_SOURCE, NEWS_SETTINGS, NOW)
        with self.assertRaises(Rejected):
            self.dn.normalize_item(news_raw(title="ISC Stormcast For Tuesday"), NEWS_SOURCE, NEWS_SETTINGS, NOW)
        ok = self.dn.normalize_item(news_raw(title="Webinars about pornography filters fail"), NEWS_SOURCE, NEWS_SETTINGS, NOW)
        self.assertTrue(ok)

    def test_strips_sans_suffix(self):
        item = self.dn.normalize_item(news_raw(title="Backdoored PHP Obfuscator, (Sun, Nov 29th)"), NEWS_SOURCE, NEWS_SETTINGS, NOW)
        self.assertEqual(item["title"], "Backdoored PHP Obfuscator")

    def test_parses_atom(self):
        body = f"""<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Atom headline about phishing</title><link rel="alternate" href="https://news.example/x"/><published>{(NOW - timedelta(hours=1)).isoformat()}</published></entry></feed>""".encode()
        items = self.dn.parse_feed(body)
        self.assertEqual(items[0]["url"], "https://news.example/x")
        self.assertTrue(self.dn.normalize_item(items[0], NEWS_SOURCE, NEWS_SETTINGS, NOW))


def usajobs_item(**kw):
    d = {
        "PositionID": "TEST-123",
        "PositionTitle": "IT Specialist (INFOSEC) Student Trainee",
        "PositionURI": "https://www.usajobs.gov:443/job/123456",
        "OrganizationName": "Cybersecurity and Infrastructure Security Agency",
        "DepartmentName": "Department of Homeland Security",
        "PositionLocationDisplay": "Washington, District of Columbia",
        "ApplicationCloseDate": (NOW + timedelta(days=12)).strftime("%Y-%m-%dT23:59:59.9970"),
        "PositionRemuneration": [{"MinimumRange": "45000", "MaximumRange": "60000", "Description": "Per Year"}],
        "UserArea": {"Details": {"JobSummary": "<p>Support cybersecurity operations.</p>"}},
    }
    d.update(kw)
    return {"MatchedObjectDescriptor": d}


class UsajobsTests(unittest.TestCase):
    def setUp(self):
        import discover_opportunities
        self.do = discover_opportunities
        self.today = NOW.date()

    def test_normalizes_valid(self):
        o = self.do.normalize(usajobs_item(), "Internship", self.today)
        self.assertEqual(o["url"], "https://www.usajobs.gov/job/123456")
        self.assertEqual(o["pay"], "$45,000–$60,000 per year")
        self.assertIn("Department of Homeland Security", o["organization"])
        self.assertEqual(o["id"], "usajobs-TEST-123")

    def test_rejects_closed(self):
        with self.assertRaises(Rejected):
            self.do.normalize(usajobs_item(ApplicationCloseDate=(NOW - timedelta(days=1)).strftime("%Y-%m-%dT23:59:59")), "Internship", self.today)

    def test_rejects_unrelated(self):
        item = usajobs_item(PositionTitle="Social Security Claims Assistant", UserArea={"Details": {"JobSummary": "Help the public."}})
        with self.assertRaises(Rejected):
            self.do.normalize(item, "Internship", self.today)

    def test_rejects_offsite_link(self):
        with self.assertRaises(Rejected):
            self.do.normalize(usajobs_item(PositionURI="https://usajobs.gov.evil.com/x"), "Internship", self.today)

    def test_no_credentials_means_skip(self):
        with mock.patch.dict("os.environ", {}, clear=True):
            self.assertIsNone(self.do.credentials())


if __name__ == "__main__":
    unittest.main()


class NycJobsTests(unittest.TestCase):
    TODAY = NOW.date()

    def row(self, **kw):
        base = {
            "job_id": "739778",
            "agency": "OFFICE OF TECHNOLOGY & INNOVATION",
            "posting_type": "External",
            "business_title": "Cyber Security Intern",
            "civil_service_title": "COLLEGE AIDE",
            "job_category": "Technology, Data & Innovation",
            "career_level": "Student",
            "salary_range_from": "18.5",
            "salary_range_to": "25",
            "salary_frequency": "Hourly",
            "work_location": "2 Metro Tech",
            "job_description": "Support NYC Cyber Command analysts.",
            "post_until": (self.TODAY + timedelta(days=20)).strftime("%d-%b-%Y").upper(),
            "posting_date": (self.TODAY - timedelta(days=3)).isoformat() + "T00:00:00.000",
        }
        base.update(kw)
        return base

    def test_keeps_student_security_job(self):
        o = nyc.normalize(self.row(), self.TODAY)
        self.assertEqual(o["type"], "Internship")
        self.assertEqual(o["id"], "nycjobs-739778")
        self.assertEqual(o["pay"], "$18.50–$25.00 per hour")
        self.assertTrue(o["url"].startswith("https://cityjobs.nyc.gov/"))
        self.assertIn("739778", o["deadline_note"])
        self.assertEqual(o["organization"], "Office of Technology & Innovation (City of New York)")

    def test_entry_level_it_job_kept(self):
        o = nyc.normalize(self.row(business_title="Computer Specialist (Help Desk)", civil_service_title="COMPUTER ASSOCIATE", career_level="Entry-Level"), self.TODAY)
        self.assertEqual(o["type"], "Entry-level job")

    def test_rejections(self):
        cases = [
            dict(posting_type="Internal"),
            dict(career_level="Experienced (non-manager)"),
            dict(business_title="Building Security Guard", civil_service_title="SPECIAL OFFICER", job_category="Public Safety"),
            dict(post_until=(self.TODAY - timedelta(days=1)).isoformat()),
            dict(post_until="", posting_date=(self.TODAY - timedelta(days=200)).isoformat()),
            dict(job_id="abc"),
        ]
        for kw in cases:
            with self.assertRaises(Rejected, msg=str(kw)):
                nyc.normalize(self.row(**kw), self.TODAY)

    def test_open_until_filled_recent(self):
        o = nyc.normalize(self.row(post_until=None), self.TODAY)
        self.assertIsNone(o["deadline"])
