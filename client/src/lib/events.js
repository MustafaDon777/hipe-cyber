import generated from "../data/generatedEvents.json";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const LEGACY_FORMATS = { virtual: "Online", online: "Online", "in-person": "In person", "in person": "In person", hybrid: "Hybrid" };
const curatedModule = Object.values(import.meta.glob("../data/curatedEvents.js", { eager: true }))[0] || {};
const curatedEvents = curatedModule.curatedEvents ?? curatedModule.default ?? [];

export const eventsGeneratedAt = generated.generated_at || null;

export function parseStart(value) {
    if (!value) return null;
    const d = DATE_ONLY.test(value) ? new Date(`${value}T00:00:00Z`) : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}

export function isHttps(url) {
    try {
        return new URL(url).protocol === "https:";
    } catch {
        return false;
    }
}

function fromCurated(e) {
    if (!e.verified_on || !isHttps(e.reg_link)) return null;
    const start = e.event_date_time;
    return {
        id: `curated-${e.event_id}`,
        title: e.event_name,
        organizer: e.host_name,
        description: e.event_desc || "",
        start,
        end: null,
        all_day: DATE_ONLY.test(start || ""),
        date_text: null,
        location: e.event_location || null,
        format: LEGACY_FORMATS[(e.event_type || "").toLowerCase()] || "Unknown",
        category: (e.cybersec_interest || "Cybersecurity").replace(/-/g, " "),
        url: e.reg_link,
        source_name: "HIPE Cyber team",
    };
}

function stillUpcoming(event, now) {
    const start = parseStart(event.start);
    if (!start) return false;
    const end = parseStart(event.end) || (event.all_day ? new Date(start.getTime() + 86400000) : start);
    return end >= now;
}

function dedupeKey(event) {
    try {
        const u = new URL(event.url);
        return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "").toLowerCase()}|${(event.start || "").slice(0, 10)}`;
    } catch {
        return `${event.url}|${event.start}`;
    }
}

export function loadEvents(now = new Date()) {
    const curated = (Array.isArray(curatedEvents) ? curatedEvents : []).map(fromCurated).filter(Boolean);
    const all = [...(generated.events || []), ...curated].filter((e) => e.title && e.organizer && isHttps(e.url) && stillUpcoming(e, now));
    const seen = new Set();
    const unique = [];
    for (const e of all) {
        const k = dedupeKey(e);
        if (seen.has(k)) continue;
        seen.add(k);
        unique.push(e);
    }
    return unique.sort((a, b) => parseStart(a.start) - parseStart(b.start));
}

export function formatWhen(event) {
    const start = parseStart(event.start);
    if (event.date_text) return event.date_text;
    if (event.all_day) {
        return start.toLocaleDateString(undefined, { weekday: "short", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
    }
    return start.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}

export function badgeParts(event) {
    const start = parseStart(event.start);
    const timeZone = event.all_day ? "UTC" : undefined;
    return {
        month: start.toLocaleDateString(undefined, { month: "short", timeZone }),
        day: start.toLocaleDateString(undefined, { day: "numeric", timeZone }),
    };
}
