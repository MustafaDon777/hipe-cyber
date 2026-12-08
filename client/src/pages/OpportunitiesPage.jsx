import { useMemo, useState } from "react";
import { Briefcase, CalendarClock, CheckCircle2, ExternalLink, GraduationCap, MapPin, Search, Trophy, Award, X } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { STALE_AFTER_DAYS, daysLeft, formatDeadline, loadOpportunities, nycjobsRetrievedOn, usajobsRetrievedOn } from "../lib/opportunities";

const TYPE_ICONS = { "Recent graduate job": Briefcase, "Entry-level job": Briefcase, Internship: Briefcase, Scholarship: GraduationCap, Competition: Trophy, Fellowship: Award, Certification: Award, Job: Briefcase, Program: Award };

function DeadlineBadge({ opp }) {
    const left = daysLeft(opp);
    if (left === null) {
        return <span className="rounded-full bg-white/5 px-3 py-1 font-Text text-sm text-[#D1D5DB]">No fixed deadline</span>;
    }
    const urgent = left <= 14;
    const label = left <= 0 ? "Closes today" : left === 1 ? "1 day left" : `${left} days left`;
    return (
        <span className={`rounded-full px-3 py-1 font-Text text-sm ${urgent ? "bg-amber-400/15 text-amber-300" : "bg-emerald-400/10 text-emerald-300"}`}>
            {label}
        </span>
    );
}

function OpportunityCard({ opp }) {
    const Icon = TYPE_ICONS[opp.type] || Award;
    const deadline = formatDeadline(opp);
    return (
        <article className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-gradient-to-b from-[#111827] to-[#0B1220] p-6 transition hover:-translate-y-1 hover:border-[#00A6FB]/60 hover:shadow-[0_10px_40px_-10px_rgba(0,166,251,0.45)]">
            <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#00A6FB]/15 px-3 py-1 font-Text text-sm text-[#7DD3FC]">
                    <Icon size={14} /> {opp.type}
                </span>
                <DeadlineBadge opp={opp} />
            </div>

            <div>
                <h3 className="font-SubHeading text-xl leading-snug text-[#F9F4F4]">{opp.title}</h3>
                <p className="mt-1 font-Text text-[#9CA3AF]">{opp.organization}</p>
            </div>

            <p className="font-Text leading-relaxed text-[#D1D5DB]">{opp.description}</p>

            <div className="rounded-xl border border-white/5 bg-black/20 p-4">
                <p className="font-SubHeading text-xs uppercase tracking-widest text-[#7DD3FC]">Who can apply</p>
                <p className="mt-1 font-Text text-sm text-[#D1D5DB]">{opp.eligibility}</p>
            </div>

            <div className="mt-auto flex flex-col gap-2 font-Text text-sm text-[#9CA3AF]">
                <span className="inline-flex items-start gap-2">
                    <CalendarClock size={16} className="mt-0.5 shrink-0 text-[#00A6FB]" />
                    <span>
                        {deadline && <span className="text-[#F9F4F4]">Deadline {deadline}. </span>}
                        {opp.deadline_note}
                    </span>
                </span>
                {opp.location && <span className="inline-flex items-center gap-2"><MapPin size={16} className="text-[#00A6FB]" />{opp.location}{opp.pay ? ` · ${opp.pay}` : ""}{opp.cost ? ` · ${opp.cost}` : ""}</span>}
                <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-[#00A6FB]" />{opp.source === "USAJOBS" ? "Listed via USAJOBS, updated " : opp.source === "NYC Jobs" ? "Listed via NYC Jobs, updated " : "Checked against the official site on "}{new Date(`${opp.verified_on}T12:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</span>
            </div>

            <a
                href={opp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#00A6FB] px-5 py-2.5 font-SubHeading text-[#09090B] transition hover:bg-[#38BDF8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7DD3FC]"
            >
                {opp.job_id ? `Find Job ID ${opp.job_id} on NYC Jobs` : "Apply on official site"} <ExternalLink size={16} />
            </a>
        </article>
    );
}

function OpportunitiesPage() {
    const [query, setQuery] = useState("");
    const [type, setType] = useState("All");

    const items = useMemo(() => loadOpportunities(), []);
    const types = useMemo(() => ["All", ...Array.from(new Set(items.map((o) => o.type))).sort()], [items]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return items.filter((o) => {
            if (type !== "All" && o.type !== type) return false;
            if (!q) return true;
            return [o.title, o.organization, o.description, o.eligibility, o.type].join(" ").toLowerCase().includes(q);
        });
    }, [items, query, type]);

    const closingSoon = items.filter((o) => {
        const d = daysLeft(o);
        return d !== null && d <= 30;
    }).length;

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <section className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#00A6FB]/40 px-4 py-1 font-Text text-sm text-[#7DD3FC]">
                            <Briefcase size={16} /> Internships · Scholarships · Competitions
                        </span>
                        <h1 className="mt-6 font-Heading text-4xl sm:text-5xl">Opportunities</h1>
                        <p className="mx-auto mt-4 max-w-2xl font-Text text-lg text-[#D1D5DB]">
                            Programs that help students build a cybersecurity career. Every listing links to the organization's official page, and you apply there.
                        </p>
                    </div>

                    <div className="mt-10 grid grid-cols-3 gap-3 sm:gap-4">
                        {[["Listed", items.length], ["Closing in 30 days", closingSoon], ["Types", types.length - 1]].map(([label, value]) => (
                            <div key={label} className="rounded-2xl border border-white/10 bg-[#0B1220] px-2 py-4 text-center sm:px-6">
                                <div className="font-Heading text-2xl text-[#00A6FB] sm:text-3xl">{value}</div>
                                <div className="font-Text text-xs uppercase tracking-wider text-[#9CA3AF] sm:text-sm">{label}</div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0B1220] p-4 sm:p-5 lg:flex-row lg:items-center">
                        <label className="relative flex-1">
                            <span className="sr-only">Search opportunities</span>
                            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search by name, organization or eligibility"
                                className="w-full rounded-full border border-white/10 bg-[#09090B] py-2.5 pl-11 pr-4 font-Text text-[#F9F4F4] placeholder-[#6B7280] focus:border-[#00A6FB] focus:outline-none"
                            />
                        </label>
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Opportunity type">
                            {types.map((t) => (
                                <button
                                    key={t}
                                    onClick={() => setType(t)}
                                    aria-pressed={type === t}
                                    className={`rounded-full px-4 py-2 font-Text text-sm transition ${type === t ? "bg-[#00A6FB] text-[#09090B]" : "bg-white/5 text-[#D1D5DB] hover:bg-white/10"}`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between font-Text text-sm text-[#9CA3AF]">
                        <span>{filtered.length} {filtered.length === 1 ? "opportunity" : "opportunities"} shown · deadlines first</span>
                        {(query || type !== "All") && (
                            <button onClick={() => { setQuery(""); setType("All"); }} className="inline-flex items-center gap-1 text-[#7DD3FC] hover:text-[#F9F4F4]">
                                <X size={14} /> Clear filters
                            </button>
                        )}
                    </div>

                    {filtered.length > 0 ? (
                        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {filtered.map((o) => <OpportunityCard key={o.id} opp={o} />)}
                        </div>
                    ) : (
                        <div className="mt-4 rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
                            <Briefcase size={40} className="mx-auto text-[#00A6FB]" />
                            <h2 className="mt-4 font-SubHeading text-2xl">{items.length === 0 ? "No open opportunities right now" : "Nothing matches your filters"}</h2>
                            <p className="mt-2 font-Text text-[#9CA3AF]">{items.length === 0 ? "Check back soon." : "Try a different search or clear the filters."}</p>
                        </div>
                    )}

                    <div className="mt-12 rounded-2xl border border-white/10 bg-[#0B1220] p-5 font-Text text-sm text-[#9CA3AF]">
                        HIPE Cyber doesn't collect applications and isn't affiliated with these organizations.{usajobsRetrievedOn && ` Federal job listings come from USAJOBS (retrieved ${usajobsRetrievedOn}). This site isn't operated, sponsored or endorsed by OPM, so follow the instructions in each official announcement.`}{nycjobsRetrievedOn && ` City of New York jobs come from the NYC Jobs dataset on NYC Open Data (retrieved ${nycjobsRetrievedOn}).`} Deadlines and eligibility can change, so confirm everything on the official page before you apply. Listings are hidden after their deadline passes, or if they haven't been rechecked in {STALE_AFTER_DAYS} days.
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default OpportunitiesPage;
