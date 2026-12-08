import { opportunities } from "../data/opportunities";
import usajobs from "../data/generatedOpportunities.json";
import nycjobs from "../data/generatedNycJobs.json";
import { isHttps } from "./events";

export const STALE_AFTER_DAYS = 120;
export const usajobsRetrievedOn = usajobs.retrieved_on || null;
export const nycjobsRetrievedOn = nycjobs.retrieved_on || null;
const DAY = 86400000;

function endOfDayET(isoDate) {
    return new Date(`${isoDate}T23:59:59-05:00`);
}

export function daysLeft(opp, now = new Date()) {
    if (!opp.deadline) return null;
    return Math.ceil((endOfDayET(opp.deadline) - now) / DAY);
}

export function formatDeadline(opp) {
    if (!opp.deadline) return null;
    return new Date(`${opp.deadline}T12:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function loadOpportunities(now = new Date()) {
    const seen = new Set();
    return [...opportunities, ...(usajobs.items || []), ...(nycjobs.items || [])]
        .filter((o) => {
            const key = o.id || o.url;
            return seen.has(key) ? false : seen.add(key);
        })
        .filter((o) => o.title && o.organization && isHttps(o.url) && o.verified_on)
        .filter((o) => now - new Date(`${o.verified_on}T00:00:00Z`) <= STALE_AFTER_DAYS * DAY)
        .filter((o) => !o.deadline || endOfDayET(o.deadline) >= now)
        .sort((a, b) => {
            if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
            if (a.deadline) return -1;
            if (b.deadline) return 1;
            return a.title.localeCompare(b.title);
        });
}
