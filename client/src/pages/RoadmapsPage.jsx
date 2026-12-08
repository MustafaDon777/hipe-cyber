import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ChevronDown, Circle, Cloud, ExternalLink, Laptop, Network, RotateCcw, ShieldCheck, Terminal } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { learningTracks } from "../data/learningTracks";

const STORAGE_KEY = "hipe-roadmap-progress-v1";
const ICONS = { it: Laptop, network: Network, os: Terminal, security: ShieldCheck, cloud: Cloud };

function readProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
}

function ProgressBar({ value }) {
    return (
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-[#00A6FB] transition-all duration-500" style={{ width: `${value}%` }} />
        </div>
    );
}

function TrackCard({ track, step, done, onToggle, onReset, open, onOpen }) {
    const Icon = ICONS[track.id] || ShieldCheck;
    const count = track.resources.filter((r) => done[r.id]).length;
    const pct = Math.round((count / track.resources.length) * 100);
    const complete = count === track.resources.length;

    return (
        <li className="relative pl-12 sm:pl-16">
            <span className={`absolute left-0 top-6 flex h-9 w-9 items-center justify-center rounded-full border font-SubHeading text-sm sm:h-11 sm:w-11 ${complete ? "border-[#00A6FB] bg-[#00A6FB] text-[#09090B]" : "border-[#00A6FB]/50 bg-[#0B1220] text-[#00A6FB]"}`}>
                {complete ? <CheckCircle2 size={20} /> : step}
            </span>

            <div className="rounded-2xl border border-white/10 bg-[#0B1220] transition hover:border-[#00A6FB]/40">
                <button onClick={onOpen} aria-expanded={open} className="flex w-full items-center gap-4 p-5 text-left sm:p-6">
                    <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00A6FB]/15 text-[#00A6FB] sm:flex"><Icon size={22} /></span>
                    <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                            <span className="font-SubHeading text-xl text-[#F9F4F4]">{track.name}</span>
                            <span className="shrink-0 font-Text text-sm text-[#9CA3AF]">{count}/{track.resources.length}</span>
                        </span>
                        <span className="mt-1 block font-Text text-[#9CA3AF]">{track.blurb}</span>
                        <span className="mt-1 block font-Text text-sm text-[#7DD3FC]">Goal: {track.goal}</span>
                        <span className="mt-3 block"><ProgressBar value={pct} /></span>
                    </span>
                    <ChevronDown size={20} className={`shrink-0 text-[#7DD3FC] transition ${open ? "rotate-180" : ""}`} />
                </button>

                {open && (
                    <div className="border-t border-white/10 px-5 pb-5 sm:px-6">
                        <ul className="divide-y divide-white/5">
                            {track.resources.map((r) => {
                                const checked = !!done[r.id];
                                return (
                                    <li key={r.id} className="flex items-start gap-3 py-4">
                                        <button
                                            onClick={() => onToggle(r.id)}
                                            aria-pressed={checked}
                                            aria-label={`${checked ? "Unmark" : "Mark"} ${r.title} as done`}
                                            className="mt-0.5 shrink-0 text-[#00A6FB]"
                                        >
                                            {checked ? <CheckCircle2 size={22} /> : <Circle size={22} className="text-[#4B5563] hover:text-[#00A6FB]" />}
                                        </button>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                                <span className={`font-SubHeading text-lg ${checked ? "text-[#6B7280] line-through" : "text-[#F9F4F4]"}`}>{r.title}</span>
                                                <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 font-Text text-sm text-[#7DD3FC] hover:text-[#F9F4F4]">
                                                    Open <ExternalLink size={14} />
                                                </a>
                                            </div>
                                            <p className="font-Text text-sm text-[#9CA3AF]">{r.provider} · {r.kind}{r.time ? ` · ${r.time}` : ""}</p>
                                            {!checked && <p className="mt-1 font-Text text-[#D1D5DB]">{r.why}</p>}
                                            <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 font-Text text-xs ${r.cost.startsWith("Free") ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300"}`}>{r.cost}</span>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-Text text-sm">
                            <Link to={track.learnPath} className="text-[#7DD3FC] hover:text-[#F9F4F4]">See this track on the Learning Hub →</Link>
                            {count > 0 && (
                                <button onClick={onReset} className="inline-flex items-center gap-1 text-[#9CA3AF] hover:text-[#F9F4F4]">
                                    <RotateCcw size={14} /> Reset this track
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </li>
    );
}

function RoadmapsPage() {
    const [done, setDone] = useState(readProgress);
    const [openId, setOpenId] = useState(learningTracks[0]?.id);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
        } catch {
            return;
        }
    }, [done]);

    const total = useMemo(() => learningTracks.reduce((n, t) => n + t.resources.length, 0), []);
    const completed = learningTracks.reduce((n, t) => n + t.resources.filter((r) => done[r.id]).length, 0);
    const pct = total ? Math.round((completed / total) * 100) : 0;
    const nextTrack = learningTracks.find((t) => t.resources.some((r) => !done[r.id]));

    const toggle = (id) => setDone((d) => {
        const next = { ...d };
        if (next[id]) delete next[id];
        else next[id] = true;
        return next;
    });

    const resetTrack = (track) => setDone((d) => {
        const next = { ...d };
        track.resources.forEach((r) => delete next[r.id]);
        return next;
    });

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <section className="mx-auto max-w-3xl px-4 sm:px-6">
                    <div className="text-center">
                        <h1 className="font-Heading text-4xl sm:text-5xl">Roadmaps</h1>
                        <p className="mx-auto mt-4 max-w-xl font-Text text-lg text-[#D1D5DB]">
                            Work through the Learning Hub step by step. Check off resources as you finish them to track your progress.
                        </p>
                    </div>

                    <div className="mt-10 rounded-2xl border border-white/10 bg-gradient-to-b from-[#111827] to-[#0B1220] p-6">
                        <div className="flex items-end justify-between gap-4">
                            <div>
                                <p className="font-Text text-sm uppercase tracking-wider text-[#9CA3AF]">Overall progress</p>
                                <p className="font-Heading text-4xl text-[#00A6FB]">{pct}%</p>
                            </div>
                            <p className="font-Text text-[#9CA3AF]">{completed} of {total} resources</p>
                        </div>
                        <div className="mt-4"><ProgressBar value={pct} /></div>
                        <p className="mt-4 font-Text text-sm text-[#9CA3AF]">
                            {nextTrack ? <>Up next: <button onClick={() => setOpenId(nextTrack.id)} className="text-[#7DD3FC] hover:text-[#F9F4F4]">{nextTrack.name}</button></> : "You've finished every track. Nice work."}
                        </p>
                    </div>

                    <ol className="relative mt-10 space-y-5 before:absolute before:bottom-6 before:left-[17px] before:top-6 before:w-px before:bg-white/10 sm:before:left-[21px]">
                        {learningTracks.map((t, i) => (
                            <TrackCard
                                key={t.id}
                                track={t}
                                step={i + 1}
                                done={done}
                                open={openId === t.id}
                                onOpen={() => setOpenId(openId === t.id ? null : t.id)}
                                onToggle={toggle}
                                onReset={() => resetTrack(t)}
                            />
                        ))}
                    </ol>

                    <p className="mt-10 text-center font-Text text-sm text-[#6B7280]">
                        Progress is saved in this browser only. Clearing your browser data resets it.
                    </p>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default RoadmapsPage;
