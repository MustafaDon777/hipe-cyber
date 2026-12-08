import { useMemo, useState } from "react";
import { CalendarDays, Clock, ExternalLink, Globe, MapPin, Search, ShieldCheck, X } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { nycGroups, nycGroupsVerifiedOn } from "../data/nycGroups";
import { badgeParts, eventsGeneratedAt, formatWhen, loadEvents, parseStart } from "../lib/events";

const FORMATS = ["All", "Online", "In person", "Hybrid"];

function DateBadge({ event }) {
    const { month, day } = badgeParts(event);
    return (
        <div className="flex flex-col items-center justify-center rounded-xl bg-[#00A6FB]/10 border border-[#00A6FB]/40 w-16 h-16 shrink-0">
            <span className="font-SubHeading text-xs uppercase tracking-widest text-[#00A6FB]">
                {month}
            </span>
            <span className="font-Heading text-2xl text-[#F9F4F4] leading-none">
                {day}
            </span>
        </div>
    );
}

function EventCard({ event }) {
    return (
        <article className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-gradient-to-b from-[#111827] to-[#0B1220] p-6 transition hover:-translate-y-1 hover:border-[#00A6FB]/60 hover:shadow-[0_10px_40px_-10px_rgba(0,166,251,0.45)]">
            <div className="flex gap-4">
                <DateBadge event={event} />
                <div className="min-w-0">
                    <h3 className="font-SubHeading text-xl text-[#F9F4F4] leading-snug">{event.title}</h3>
                    <p className="font-Text text-[#9CA3AF] mt-1">{event.organizer}</p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                {event.format !== "Unknown" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#00A6FB]/15 px-3 py-1 font-Text text-sm text-[#7DD3FC]">
                        <Globe size={14} /> {event.format}
                    </span>
                )}
                <span className="rounded-full bg-white/5 px-3 py-1 font-Text text-sm text-[#D1D5DB]">{event.category}</span>
            </div>

            {event.description && <p className="font-Text text-[#D1D5DB] text-base leading-relaxed line-clamp-4">{event.description}</p>}

            <div className="mt-auto flex flex-col gap-2 font-Text text-sm text-[#9CA3AF]">
                <span className="inline-flex items-center gap-2"><Clock size={16} className="text-[#00A6FB]" />{formatWhen(event)}</span>
                {event.location && <span className="inline-flex items-center gap-2"><MapPin size={16} className="text-[#00A6FB]" />{event.location}</span>}
                <span className="inline-flex items-center gap-2"><ShieldCheck size={16} className="text-[#00A6FB]" />Listed via {event.source_name}</span>
            </div>

            <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#00A6FB] px-5 py-2.5 font-SubHeading text-[#09090B] transition hover:bg-[#38BDF8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7DD3FC]"
            >
                View on organizer site <ExternalLink size={16} />
            </a>
        </article>
    );
}

function Stat({ label, value }) {
    return (
        <div className="rounded-2xl border border-white/10 bg-[#0B1220] px-2 py-4 text-center sm:px-6">
            <div className="font-Heading text-2xl sm:text-3xl text-[#00A6FB]">{value}</div>
            <div className="font-Text text-xs sm:text-sm uppercase tracking-wider text-[#9CA3AF]">{label}</div>
        </div>
    );
}

function EventsPage() {
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("All");
    const [format, setFormat] = useState("All");

    const events = useMemo(loadEvents, []);
    const categories = useMemo(() => ["All", ...Array.from(new Set(events.map((e) => e.category))).sort()], [events]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return events.filter((e) => {
            if (category !== "All" && e.category !== category) return false;
            if (format !== "All" && e.format !== format) return false;
            if (!q) return true;
            return [e.title, e.organizer, e.description, e.location, e.category].filter(Boolean).join(" ").toLowerCase().includes(q);
        });
    }, [events, query, category, format]);

    const in30 = events.filter((e) => parseStart(e.start) - new Date() < 30 * 86400000).length;
    const online = events.filter((e) => e.format === "Online").length;
    const updated = eventsGeneratedAt ? new Date(eventsGeneratedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : null;
    const hasFilters = query || category !== "All" || format !== "All";

    return (
        <>
            <NavBar />

            <main className="min-h-screen bg-[#09090B] text-[#F9F4F4] pt-28 pb-20">
                <section className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#00A6FB]/40 px-4 py-1 font-Text text-sm text-[#7DD3FC]">
                            <CalendarDays size={16} /> Updated automatically from official organizers
                        </span>
                        <h1 className="mt-6 font-Heading text-4xl sm:text-5xl">Cybersecurity Events</h1>
                        <p className="mx-auto mt-4 max-w-2xl font-Text text-lg text-[#D1D5DB]">
                            Conferences, webinars, workshops and competitions from trusted cybersecurity organizations. Pick an event and register directly on the organizer's website.
                        </p>
                    </div>

                    <div className="mt-10 grid grid-cols-3 gap-3 sm:gap-4">
                        <Stat label="Upcoming events" value={events.length} />
                        <Stat label="Next 30 days" value={in30} />
                        <Stat label="Online" value={online} />
                    </div>

                    <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0B1220] p-4 sm:p-5 lg:flex-row lg:items-center">
                        <label className="relative flex-1">
                            <span className="sr-only">Search events</span>
                            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search by title, organizer or topic"
                                className="w-full rounded-full border border-white/10 bg-[#09090B] py-2.5 pl-11 pr-4 font-Text text-[#F9F4F4] placeholder-[#6B7280] focus:border-[#00A6FB] focus:outline-none"
                            />
                        </label>
                        <label className="flex items-center gap-2">
                            <span className="sr-only">Category</span>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="rounded-full border border-white/10 bg-[#09090B] px-4 py-2.5 font-Text text-[#F9F4F4] focus:border-[#00A6FB] focus:outline-none"
                            >
                                {categories.map((c) => <option key={c} value={c}>{c === "All" ? "All categories" : c}</option>)}
                            </select>
                        </label>
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Event format">
                            {FORMATS.map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setFormat(f)}
                                    aria-pressed={format === f}
                                    className={`rounded-full px-4 py-2 font-Text text-sm transition ${format === f ? "bg-[#00A6FB] text-[#09090B]" : "bg-white/5 text-[#D1D5DB] hover:bg-white/10"}`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between font-Text text-sm text-[#9CA3AF]">
                        <span>{filtered.length} {filtered.length === 1 ? "event" : "events"} shown</span>
                        {hasFilters && (
                            <button
                                onClick={() => { setQuery(""); setCategory("All"); setFormat("All"); }}
                                className="inline-flex items-center gap-1 text-[#7DD3FC] hover:text-[#F9F4F4]"
                            >
                                <X size={14} /> Clear filters
                            </button>
                        )}
                    </div>

                    {filtered.length > 0 ? (
                        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {filtered.map((e) => <EventCard key={e.id} event={e} />)}
                        </div>
                    ) : (
                        <div className="mt-4 rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
                            <CalendarDays size={40} className="mx-auto text-[#00A6FB]" />
                            <h2 className="mt-4 font-SubHeading text-2xl">
                                {events.length === 0 ? "No upcoming events right now" : "No events match your filters"}
                            </h2>
                            <p className="mt-2 font-Text text-[#9CA3AF]">
                                {events.length === 0 ? "New events are checked every day. Come back soon." : "Try a different search or clear the filters."}
                            </p>
                        </div>
                    )}

                    <div className="mt-16">
                        <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">In New York City</p>
                        <h2 className="mt-2 font-SubHeading text-3xl">NYC groups to follow</h2>
                        <p className="mt-2 max-w-2xl font-Text text-[#9CA3AF]">These groups run cybersecurity events in the city every year. Follow them so you hear about the next one first.</p>
                        <div className="mt-6 grid gap-5 md:grid-cols-2">
                            {nycGroups.map((g) => (
                                <a key={g.url} href={g.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition hover:border-[#00A6FB]/60">
                                    <div className="flex items-start justify-between gap-3">
                                        <h3 className="font-SubHeading text-lg text-[#F9F4F4]">{g.name}</h3>
                                        <ExternalLink size={16} className="mt-1 shrink-0 text-[#6B7280] group-hover:text-[#7DD3FC]" />
                                    </div>
                                    <p className="font-Text text-[#D1D5DB]">{g.what}</p>
                                    <p className="mt-auto inline-flex items-center gap-2 pt-1 font-Text text-sm text-[#9CA3AF]"><Clock size={14} className="text-[#00A6FB]" />{g.when}</p>
                                </a>
                            ))}
                        </div>
                        <p className="mt-3 font-Text text-xs text-[#6B7280]">Checked {new Date(`${nycGroupsVerifiedOn}T12:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}.</p>
                    </div>

                    <div className="mt-12 rounded-2xl border border-white/10 bg-[#0B1220] p-5 font-Text text-sm text-[#9CA3AF]">
                        <p>
                            HIPE Cyber does not host these events or collect registrations. Details come from each organizer and can change, so confirm the date, cost and eligibility on the organizer's page before you register.
                        </p>
                        {updated && <p className="mt-2">Event list last changed {updated}.</p>}
                    </div>
                </section>
            </main>

            <Footer />
        </>
    );
}

export default EventsPage;
