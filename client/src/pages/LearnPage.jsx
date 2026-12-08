import { Link } from "react-router-dom";
import { ArrowRight, BookOpenText, Cloud, GraduationCap, Laptop, ListChecks, Network, ShieldCheck, Terminal } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { learningTracks } from "../data/learningTracks";

export const TRACK_ICONS = { it: Laptop, network: Network, os: Terminal, security: ShieldCheck, cloud: Cloud };

function LearnPage() {
    const total = learningTracks.reduce((n, t) => n + t.resources.length, 0);
    const free = learningTracks.reduce((n, t) => n + t.resources.filter((r) => r.cost.startsWith("Free")).length, 0);

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <section className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#00A6FB]/40 px-4 py-1 font-Text text-sm text-[#7DD3FC]">
                            <BookOpenText size={16} /> {total} hand-picked resources · {free} free to start
                        </span>
                        <h1 className="mt-6 font-Heading text-4xl sm:text-5xl">Learning Hub</h1>
                        <p className="mx-auto mt-4 max-w-2xl font-Text text-lg text-[#D1D5DB]">
                            The best free courses, labs and books for learning cybersecurity, picked so you don’t have to sort through hundreds of options. Work through the tracks in order.
                        </p>
                    </div>

                    <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {learningTracks.map((t, i) => {
                            const Icon = TRACK_ICONS[t.id] || ShieldCheck;
                            return (
                                <li key={t.id}>
                                    <Link to={t.learnPath} className="group flex h-full flex-col rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition hover:-translate-y-1 hover:border-[#00A6FB]/60">
                                        <div className="flex items-center justify-between">
                                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#00A6FB]/15 text-[#00A6FB]"><Icon size={22} /></span>
                                            <span className="font-SubHeading text-sm text-[#6B7280]">Step {i + 1}</span>
                                        </div>
                                        <h2 className="mt-5 font-SubHeading text-xl">{t.name}</h2>
                                        <p className="mt-2 font-Text text-[#9CA3AF]">{t.blurb}</p>
                                        <p className="mt-3 font-Text text-sm text-[#D1D5DB]"><span className="text-[#7DD3FC]">You’ll be able to:</span> {t.goal}</p>
                                        <span className="mt-auto inline-flex items-center gap-1 pt-5 font-Text text-[#7DD3FC] group-hover:text-[#F9F4F4]">
                                            {t.resources.length} resources <ArrowRight size={16} />
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                        <li>
                            <Link to="/roadmaps" className="flex h-full flex-col justify-between rounded-2xl bg-[#00A6FB] p-6 text-[#09090B] transition hover:bg-[#38BDF8]">
                                <ListChecks size={28} />
                                <div className="mt-6">
                                    <h2 className="font-SubHeading text-xl">Track your progress</h2>
                                    <p className="mt-2 font-Text">Check off each resource on Roadmaps as you finish it and see how far you’ve come.</p>
                                </div>
                                <span className="mt-5 inline-flex items-center gap-1 font-SubHeading">Open Roadmaps <ArrowRight size={16} /></span>
                            </Link>
                        </li>
                    </ol>

                    <Link to="/cuny" className="mt-10 flex flex-col gap-4 rounded-2xl border border-white/10 bg-gradient-to-r from-[#0B1E33] to-[#0B1220] p-6 transition hover:border-[#00A6FB]/60 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                        <div className="flex items-start gap-4">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00A6FB]/15 text-[#00A6FB]"><GraduationCap size={22} /></span>
                            <div>
                                <h2 className="font-SubHeading text-xl">Want a degree or certificate?</h2>
                                <p className="mt-1 font-Text text-[#9CA3AF]">CUNY offers cybersecurity programs from associate degrees to master’s. See them all in one place.</p>
                            </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 font-Text text-[#7DD3FC]">CUNY Cyber <ArrowRight size={16} /></span>
                    </Link>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default LearnPage;
