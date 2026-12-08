import { useMemo } from "react";
import { Link } from "react-router-dom";
import { SignedIn, SignedOut } from "@clerk/clerk-react";
import { ArrowRight, BookOpen, Briefcase, CalendarDays, GraduationCap, Handshake, MessagesSquare, Newspaper, ShieldCheck, Users } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { badgeParts, formatWhen, loadEvents } from "../lib/events";
import { daysLeft, formatDeadline, loadOpportunities } from "../lib/opportunities";
import { cunyPrograms } from "../data/cunyPrograms";

const CUNY_LEVELS = ["Associate", "Bachelor’s", "Master’s", "Certificate"];

const FEATURES = [
    { to: "/events", icon: CalendarDays, title: "Events", text: "Conferences, webinars and workshops from trusted organizers, checked every day." },
    { to: "/opportunities", icon: Briefcase, title: "Opportunities", text: "Internships, scholarships and competitions, with deadlines up front." },
    { to: "/roadmaps", icon: BookOpen, title: "Roadmaps", text: "Step-by-step learning tracks with a progress tracker, from IT basics to cloud security." },
    { to: "/learn", icon: GraduationCap, title: "Learning Hub", text: "Free courses on IT, networking, operating systems, security and cloud." },
    { to: "/news", icon: Newspaper, title: "Current News", text: "Today's cybersecurity headlines from trusted sources, refreshed automatically." },
    { to: "/forum", icon: MessagesSquare, title: "Forum", text: "Ask questions and talk careers with other CUNY students." },
];

const VALUES = [
    { icon: ShieldCheck, title: "Integrity", text: "Only verified listings and official links. No guesswork." },
    { icon: Handshake, title: "Collaboration", text: "Students helping students learn, build and get hired." },
    { icon: Users, title: "Inclusivity", text: "Every major and every experience level is welcome." },
];

function SectionHeader({ eyebrow, title, to, cta }) {
    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">{eyebrow}</p>
                <h2 className="mt-2 font-SubHeading text-3xl text-[#F9F4F4] sm:text-4xl">{title}</h2>
            </div>
            {to && (
                <Link to={to} className="inline-flex items-center gap-1 font-Text text-[#7DD3FC] hover:text-[#F9F4F4]">
                    {cta} <ArrowRight size={16} />
                </Link>
            )}
        </div>
    );
}

function LandingPage() {
    const events = useMemo(() => loadEvents(), []);
    const opps = useMemo(() => loadOpportunities(), []);
    const nextEvents = events.slice(0, 3);
    const deadlines = opps.filter((o) => o.deadline).slice(0, 3);
    const cunyColleges = new Set(cunyPrograms.map((p) => p.college)).size;
    const cunyPicks = CUNY_LEVELS.slice(0, 3).map((l) => cunyPrograms.find((p) => p.level === l)).filter(Boolean);
    const nextCunyEvent = events.find((e) => e.tag === "CUNY");

    return (
        <>
            <NavBar />
            <main className="bg-[#09090B] text-[#F9F4F4]">
                <section className="relative overflow-hidden">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-40"
                        style={{
                            backgroundImage: "linear-gradient(rgba(0,166,251,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,166,251,0.08) 1px, transparent 1px)",
                            backgroundSize: "48px 48px",
                            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
                            WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
                        }}
                    />
                    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full bg-[#00A6FB]/20 blur-3xl" />

                    <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pb-24 pt-36 text-center sm:px-6 sm:pt-44">
                        <span className="rounded-full border border-[#00A6FB]/40 px-4 py-1 font-Text text-sm text-[#7DD3FC]">Built by HIPE for the CUNY community</span>
                        <h1 className="mt-6 font-Heading text-4xl leading-tight sm:text-6xl">
                            Your future in cybersecurity <span className="text-[#00A6FB]">starts here.</span>
                        </h1>
                        <p className="mt-6 max-w-2xl font-Text text-lg text-[#D1D5DB] sm:text-xl">
                            Find real events, internships and scholarships, learn the fundamentals, and connect with students on the same path. No experience needed.
                        </p>
                        <div className="mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                            <Link to="/opportunities" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#00A6FB] px-7 py-3 font-SubHeading text-lg text-[#09090B] transition hover:bg-[#38BDF8]">
                                Find opportunities <ArrowRight size={18} />
                            </Link>
                            <Link to="/events" className="inline-flex items-center justify-center rounded-full border border-white/20 px-7 py-3 font-SubHeading text-lg transition hover:border-[#00A6FB] hover:text-[#00A6FB]">
                                Browse events
                            </Link>
                        </div>

                        <dl className="mt-14 grid w-full max-w-xl grid-cols-2 gap-4">
                            <div className="rounded-2xl border border-white/10 bg-[#0B1220]/80 py-4">
                                <dt className="font-Text text-sm uppercase tracking-wider text-[#9CA3AF]">Upcoming events</dt>
                                <dd className="font-Heading text-3xl text-[#00A6FB]">{events.length}</dd>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-[#0B1220]/80 py-4">
                                <dt className="font-Text text-sm uppercase tracking-wider text-[#9CA3AF]">Opportunities</dt>
                                <dd className="font-Heading text-3xl text-[#00A6FB]">{opps.length}</dd>
                            </div>
                        </dl>
                    </div>
                </section>

                <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
                    <SectionHeader eyebrow="What you'll find" title="Everything in one place" />
                    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {FEATURES.map(({ to, icon: Icon, title, text }) => (
                            <Link key={to} to={to} className="group flex flex-col rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition hover:-translate-y-1 hover:border-[#00A6FB]/60">
                                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#00A6FB]/15 text-[#00A6FB]"><Icon size={22} /></span>
                                <h3 className="mt-5 font-SubHeading text-xl">{title}</h3>
                                <p className="mt-2 font-Text text-[#9CA3AF]">{text}</p>
                                <span className="mt-auto inline-flex items-center gap-1 pt-5 font-Text text-[#7DD3FC] group-hover:text-[#F9F4F4]">
                                    Open <ArrowRight size={16} />
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>

                {nextEvents.length > 0 && (
                    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
                        <SectionHeader eyebrow="Coming up" title="Next events" to="/events" cta="All events" />
                        <ul className="mt-8 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#0B1220]">
                            {nextEvents.map((e) => {
                                const { month, day } = badgeParts(e);
                                return (
                                    <li key={e.id}>
                                        <a href={e.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-5 p-5 transition hover:bg-white/5">
                                            <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-[#00A6FB]/40 bg-[#00A6FB]/10">
                                                <span className="font-SubHeading text-xs uppercase text-[#00A6FB]">{month}</span>
                                                <span className="font-Heading text-xl leading-none">{day}</span>
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-SubHeading text-lg">{e.title}</span>
                                                <span className="block truncate font-Text text-sm text-[#9CA3AF]">{e.organizer} · {formatWhen(e)}</span>
                                            </span>
                                            <ArrowRight size={18} className="shrink-0 text-[#7DD3FC]" />
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                {deadlines.length > 0 && (
                    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
                        <SectionHeader eyebrow="Don't miss" title="Upcoming deadlines" to="/opportunities" cta="All opportunities" />
                        <div className="mt-8 grid gap-5 md:grid-cols-3">
                            {deadlines.map((o) => {
                                const left = daysLeft(o);
                                return (
                                    <a key={o.id} href={o.url} target="_blank" rel="noopener noreferrer" className="flex flex-col rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition hover:border-[#00A6FB]/60">
                                        <span className="font-Text text-sm text-[#7DD3FC]">{o.type}</span>
                                        <span className="mt-2 font-SubHeading text-lg leading-snug">{o.title}</span>
                                        <span className="mt-1 font-Text text-sm text-[#9CA3AF]">{o.organization}</span>
                                        <span className={`mt-4 font-Text text-sm ${left <= 14 ? "text-amber-300" : "text-emerald-300"}`}>
                                            Due {formatDeadline(o)} · {left <= 0 ? "today" : `${left} ${left === 1 ? "day" : "days"} left`}
                                        </span>
                                    </a>
                                );
                            })}
                        </div>
                    </section>
                )}

                <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
                    <SectionHeader eyebrow="At CUNY" title="Cybersecurity programs across CUNY" to="/cuny" cta="Explore CUNY Cyber" />
                    <div className="mt-8 grid gap-6 rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-8 lg:grid-cols-[1fr_1.5fr]">
                        <div className="flex flex-col">
                            <p className="font-Text text-lg text-[#D1D5DB]">
                                {cunyPrograms.length} degrees and certificates at {cunyColleges} CUNY colleges, from two-year associate programs to master's degrees, plus transfer paths and paid internships.
                            </p>
                            <div className="mt-5 flex flex-wrap gap-2">
                                {CUNY_LEVELS.map((l) => {
                                    const n = cunyPrograms.filter((p) => p.level === l).length;
                                    return n ? (
                                        <span key={l} className="rounded-full bg-white/5 px-3 py-1.5 font-Text text-sm text-[#D1D5DB]">
                                            {l} <span className="text-[#7DD3FC]">{n}</span>
                                        </span>
                                    ) : null;
                                })}
                            </div>
                            {nextCunyEvent && (
                                <a href={nextCunyEvent.url} target="_blank" rel="noopener noreferrer" className="mt-6 flex items-center gap-3 rounded-xl border border-white/10 p-4 transition hover:border-[#00A6FB]/60">
                                    <CalendarDays size={20} className="shrink-0 text-[#00A6FB]" />
                                    <span className="min-w-0">
                                        <span className="block font-Text text-xs uppercase tracking-wider text-[#9CA3AF]">Next campus event</span>
                                        <span className="block truncate font-SubHeading">{nextCunyEvent.title}</span>
                                        <span className="block truncate font-Text text-sm text-[#9CA3AF]">{nextCunyEvent.organizer} · {formatWhen(nextCunyEvent)}</span>
                                    </span>
                                </a>
                            )}
                            <Link to="/cuny" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[#00A6FB] px-6 py-2.5 font-SubHeading text-[#09090B] transition hover:bg-[#38BDF8] lg:mt-auto">
                                See all CUNY programs <ArrowRight size={18} />
                            </Link>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                            {cunyPicks.map((p) => (
                                <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-1 rounded-xl border border-white/10 bg-[#09090B] p-5 transition hover:border-[#00A6FB]/60">
                                    <span className="inline-flex items-center gap-2 font-Text text-sm text-[#7DD3FC]"><GraduationCap size={16} />{p.level}</span>
                                    <span className="font-SubHeading text-lg leading-snug">{p.name}</span>
                                    <span className="font-Text text-sm text-[#9CA3AF]">{p.college}</span>
                                </a>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="about" className="border-y border-white/10 bg-[#0B1220]">
                    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
                        <div>
                            <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">Our mission</p>
                            <h2 className="mt-2 font-SubHeading text-3xl sm:text-4xl">Helping CUNY students break into cybersecurity</h2>
                            <p className="mt-5 font-Text text-lg leading-relaxed text-[#D1D5DB]">
                                HIPE Cyber brings together students from across CUNY's campuses, of any major and any experience level, to explore cybersecurity, find trustworthy opportunities and grow together.
                            </p>
                        </div>
                        <ul className="grid gap-4">
                            {VALUES.map(({ icon: Icon, title, text }) => (
                                <li key={title} className="flex gap-4 rounded-2xl border border-white/10 bg-[#09090B] p-5">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A6FB]/15 text-[#00A6FB]"><Icon size={20} /></span>
                                    <span>
                                        <span className="block font-SubHeading text-lg">{title}</span>
                                        <span className="block font-Text text-[#9CA3AF]">{text}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
                    <SignedOut>
                        <h2 className="font-SubHeading text-3xl sm:text-4xl">Join the community</h2>
                        <p className="mx-auto mt-4 max-w-xl font-Text text-lg text-[#D1D5DB]">Create an account to post in the forum and connect with other CUNY students.</p>
                        <Link to="/sign-up" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#00A6FB] px-7 py-3 font-SubHeading text-lg text-[#09090B] transition hover:bg-[#38BDF8]">
                            Create an account <ArrowRight size={18} />
                        </Link>
                    </SignedOut>
                    <SignedIn>
                        <h2 className="font-SubHeading text-3xl sm:text-4xl">Pick up where you left off</h2>
                        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                            <Link to="/forum" className="rounded-full bg-[#00A6FB] px-7 py-3 font-SubHeading text-lg text-[#09090B] hover:bg-[#38BDF8]">Go to the forum</Link>
                            <Link to="/profile" className="rounded-full border border-white/20 px-7 py-3 font-SubHeading text-lg hover:border-[#00A6FB] hover:text-[#00A6FB]">Your profile</Link>
                        </div>
                    </SignedIn>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default LandingPage;
