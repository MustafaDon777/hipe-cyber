from collections import Counter
from discover_events import load_config, fetch_calendar

config = load_config()

for source in config["sources"]:

    if not source.get("enabled"):
        continue

    calendar = fetch_calendar(source)
    events = calendar.walk("VEVENT")

    print("\nSource:", source["name"])
    print("Total entries:", len(events))

    print("\nEvent statuses:")
    print(Counter(
        str(event.get("STATUS", "MISSING"))
        for event in events
    ))

    print("\nCalendar structure:")
    print("Missing URL:", sum(
        not event.get("URL") for event in events
    ))

    print("Recurring entries:", sum(
        bool(event.get("RRULE")) for event in events
    ))

    print("\nSample entries:")

    for event in events[-5:]:
        print("-" * 40)
        print("Title:", event.get("SUMMARY"))
        print("Date:", event.get("DTSTART"))
        print("Status:", event.get("STATUS"))
        print("URL:", event.get("URL"))