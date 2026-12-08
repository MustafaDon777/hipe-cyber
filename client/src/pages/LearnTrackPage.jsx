import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ExternalLink, ListChecks, ShieldCheck } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { learningTracks, learningVerifiedOn } from "../data/learningTracks";
import { TRACK_ICONS } from "./LearnPage";

function LearnTrackPage({ trackId }) {
    const index = learningTracks.findIndex((t) => t.id === trackId);
    const track = learningTracks[index];
    const prev = learningTracks[index - 1];
    const next = learningTracks[index + 1];
    const Icon = TRACK_ICONS[trackId] || ShieldCheck;
    const checked = new Date(`${learningVerifiedOn}T12:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

    if (!track) return null;

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <section className="mx-auto max-w-4xl px-4 sm:px-6">
                    <Link to="/learn" className="inline-flex items-center gap-1 font-Text text-sm text-[#7DD3FC] hover:text-[#F9F4F4]">
                        <ArrowLeft size={14} /> Learning Hub
                    </Link>

                    <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#00A6FB]/15 text-[#00A6FB]"><Icon size={28} /></span>
                        <div>
                            <p className="font-SubHeading text-sm uppercase tracking-widest text-[#00A6FB]">Track {index + 1} of {learningTracks.length}</p>
                            <h1 className="mt-1 font-Heading text-3xl sm:text-4xl">{track.name}</h1>
                            <p className="mt-3 font-Text text-lg text-[#D1D5DB]">{track.blurb}</p>
                            <p className="mt-2 font-Text text-[#9CA3AF]"><span className="text-[#7DD3FC]">By the end you’ll be able to:</span> {track.goal}</p>
                        </div>
                    </div>

                    <Link to="/roadmaps" className="mt-8 flex items-center justify-between rounded-2xl border border-[#00A6FB]/40 bg-[#0B1E33] p-5 transition hover:border-[#00A6FB]">
                        <span className="inline-flex items-center gap-3 font-Text text-[#D1D5DB]"><ListChecks size={20} className="text-[#00A6FB]" />Check these off on Roadmaps to track your progress</span>
                        <ArrowRight size={18} className="text-[#7DD3FC]" />
                    </Link>

                    <ol className="mt-8 space-y-4">
                        {track.resources.map((r, i) => (
                            <li key={r.id}>
                                <a href={r.url} target="_blank" rel="noopener noreferrer" className="group flex gap-5 rounded-2xl border border-white/10 bg-[#0B1220] p-5 transition hover:border-[#00A6FB]/60 sm:p-6">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#00A6FB]/50 font-SubHeading text-[#00A6FB]">{i + 1}</span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                            <h2 className="font-SubHeading text-xl text-[#F9F4F4] group-hover:text-[#7DD3FC]">{r.title}</h2>
                                            <span className="inline-flex items-center gap-1 font-Text text-sm text-[#7DD3FC]">Open <ExternalLink size={14} /></span>
                                        </div>
                                        <p className="mt-1 font-Text text-sm text-[#9CA3AF]">{r.provider} · {r.kind}{r.time ? ` · ${r.time}` : ""}</p>
                                        <p className="mt-3 font-Text leading-relaxed text-[#D1D5DB]">{r.why}</p>
                                        <span className={`mt-3 inline-block rounded-full px-3 py-1 font-Text text-xs ${r.cost.startsWith("Free") ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300"}`}>{r.cost}</span>
                                    </div>
                                </a>
                            </li>
                        ))}
                    </ol>

                    <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-between">
                        {prev ? (
                            <Link to={prev.learnPath} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 font-Text text-[#D1D5DB] hover:border-[#00A6FB]">
                                <ArrowLeft size={16} /> {prev.name}
                            </Link>
                        ) : <span />}
                        {next && (
                            <Link to={next.learnPath} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#00A6FB] px-5 py-2.5 font-SubHeading text-[#09090B] hover:bg-[#38BDF8]">
                                Next: {next.name} <ArrowRight size={16} />
                            </Link>
                        )}
                    </div>

                    <p className="mt-10 font-Text text-sm text-[#6B7280]">
                        Links and prices were checked on {checked}. Providers can change what’s free, so check the page before you sign up for anything.
                    </p>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default LearnTrackPage;
