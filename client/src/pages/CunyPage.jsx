import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, Building2, CalendarDays, ExternalLink, GraduationCap, MapPin, Route } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { cunyHubs, cunyPathways, cunyPrograms, cunyVerifiedOn } from "../data/cunyPrograms";
import { badgeParts, formatWhen, loadEvents } from "../lib/events";

const LEVELS = ["All", "Associate", "Bachelor’s", "Master’s", "Certificate"];

function ProgramCard({ p }) {
    return (
        <a href={p.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition hover:-translate-y-1 hover:border-[#00A6FB]/60">
            <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#00A6FB]/15 px-3 py-1 font-Text text-sm text-[#7DD3FC]">{p.level}</span>
                {p.highlight && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 px-3 py-1 font-Text text-sm text-emerald-300"><Award size={14} />{p.highlight}</span>}
            </div>
            <h3 className="font-SubHeading text-xl leading-snug text-[#F9F4F4]">{p.name}</h3>
            <p className="inline-flex items-center gap-2 font-Text text-[#9CA3AF]"><Building2 size={16} className="text-[#00A6FB]" />{p.college}</p>
            <p className="font-Text leading-relaxed text-[#D1D5DB]">{p.summary}</p>
            <div className="mt-auto flex items-center justify-between pt-2 font-Text text-sm">
                <span className="inline-flex items-center gap-1 text-[#9CA3AF]"><MapPin size={14} />{p.borough}</span>
                <span className="inline-flex items-center gap-1 text-[#7DD3FC] group-hover:text-[#F9F4F4]">Official page <ExternalLink size={14} /></span>
            </div>
        </a>
    );
}

function CunyPage() {
    const [level, setLevel] = useState("All");
    const programs = useMemo(() => cunyPrograms.filter((p) => level === "All" || p.level === level), [level]);
    const cunyEvents = useMemo(() => loadEvents().filter((e) => e.tag === "CUNY").slice(0, 6), []);
    const checked = new Date(`${cunyVerifiedOn}T12:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <section className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#00A6FB]/40 px-4 py-1 font-Text text-sm text-[#7DD3FC]">
                            <GraduationCap size={16} /> Across CUNY’s campuses
                        </span>
                        <h1 className="mt-6 font-Heading text-4xl sm:text-5xl">Cybersecurity at CUNY</h1>
                        <p className="mx-auto mt-4 max-w-2xl font-Text text-lg text-[#D1D5DB]">
                            CUNY has cybersecurity degrees at every level, from two-year associate programs to master’s degrees. Here’s where to find them, how to move between them, and what’s happening on campus.
                        </p>
                    </div>

                    <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">Programs</p>
                            <h2 className="mt-2 font-SubHeading text-3xl">Degrees and certificates</h2>
                        </div>
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Program level">
                            {LEVELS.map((l) => (
                                <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l}
                                    className={`rounded-full px-4 py-2 font-Text text-sm transition ${level === l ? "bg-[#00A6FB] text-[#09090B]" : "bg-white/5 text-[#D1D5DB] hover:bg-white/10"}`}>
                                    {l}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {programs.map((p) => <ProgramCard key={p.id} p={p} />)}
                    </div>

                    <div className="mt-16">
                        <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">Ways in</p>
                        <h2 className="mt-2 font-SubHeading text-3xl">Transfer paths and internships</h2>
                        <div className="mt-6 grid gap-5 md:grid-cols-3">
                            {cunyPathways.map((w) => (
                                <a key={w.title} href={w.url} target="_blank" rel="noopener noreferrer" className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition hover:border-[#00A6FB]/60">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00A6FB]/15 text-[#00A6FB]"><Route size={20} /></span>
                                    <h3 className="font-SubHeading text-lg">{w.title}</h3>
                                    <p className="font-Text text-[#9CA3AF]">{w.text}</p>
                                    <span className="mt-auto inline-flex items-center gap-1 pt-1 font-Text text-sm text-[#7DD3FC]">Learn more <ExternalLink size={14} /></span>
                                </a>
                            ))}
                        </div>
                    </div>

                    <div className="mt-16 grid gap-10 lg:grid-cols-[3fr_2fr]">
                        <div>
                            <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">On campus</p>
                            <h2 className="mt-2 font-SubHeading text-3xl">CUNY cyber events</h2>
                            {cunyEvents.length > 0 ? (
                                <ul className="mt-6 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#0B1220]">
                                    {cunyEvents.map((e) => {
                                        const { month, day } = badgeParts(e);
                                        return (
                                            <li key={e.id}>
                                                <a href={e.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-5 transition hover:bg-white/5">
                                                    <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-[#00A6FB]/40 bg-[#00A6FB]/10">
                                                        <span className="font-SubHeading text-xs uppercase text-[#00A6FB]">{month}</span>
                                                        <span className="font-Heading text-xl leading-none">{day}</span>
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block font-SubHeading text-lg">{e.title}</span>
                                                        <span className="block font-Text text-sm text-[#9CA3AF]">{e.organizer} · {formatWhen(e)}</span>
                                                    </span>
                                                    <ArrowRight size={18} className="shrink-0 text-[#7DD3FC]" />
                                                </a>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-8">
                                    <CalendarDays size={32} className="text-[#00A6FB]" />
                                    <p className="mt-3 font-SubHeading text-lg">No CUNY cyber events posted right now</p>
                                    <p className="mt-1 font-Text text-[#9CA3AF]">We check campus calendars automatically. In the meantime, there are online events open to everyone.</p>
                                    <Link to="/events" className="mt-4 inline-flex items-center gap-1 font-Text text-[#7DD3FC] hover:text-[#F9F4F4]">Browse all events <ArrowRight size={16} /></Link>
                                </div>
                            )}
                        </div>
                        <div>
                            <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">Campus hubs</p>
                            <h2 className="mt-2 font-SubHeading text-3xl">Where to plug in</h2>
                            <ul className="mt-6 space-y-3">
                                {cunyHubs.map((h) => (
                                    <li key={h.name}>
                                        <a href={h.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B1220] p-5 transition hover:border-[#00A6FB]/60">
                                            <span>
                                                <span className="block font-SubHeading text-lg">{h.name}</span>
                                                <span className="block font-Text text-sm text-[#9CA3AF]">{h.college}</span>
                                            </span>
                                            <ExternalLink size={16} className="text-[#7DD3FC]" />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                            <Link to="/roadmaps" className="mt-6 flex items-center justify-between rounded-2xl bg-[#00A6FB] p-5 text-[#09090B] transition hover:bg-[#38BDF8]">
                                <span>
                                    <span className="block font-SubHeading text-lg">New to cybersecurity?</span>
                                    <span className="block font-Text text-sm">Follow the Roadmaps, step by step</span>
                                </span>
                                <ArrowRight size={20} />
                            </Link>
                        </div>
                    </div>

                    <p className="mt-12 font-Text text-sm text-[#6B7280]">
                        Program details were checked against each college’s official page on {checked}. Requirements and offerings change, so confirm on the official page or with an advisor before you apply.
                    </p>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default CunyPage;
