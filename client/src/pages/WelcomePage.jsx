import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { AlertTriangle, ArrowLeft, ArrowRight, Briefcase, CalendarDays, Check, GraduationCap, Loader2, Map, MessageSquare, Search, Sparkles } from "lucide-react";
import NavBar from "../components/NavBar";
import { supabase } from "../lib/supabase";
import { learningTracks } from "../data/learningTracks";
import { campusOptions, interestOptions, majorOptions } from "../data/profileOptions";

const STATUS = [
    { value: "Student", label: "Student", text: "Taking classes right now" },
    { value: "Intern", label: "Intern", text: "In an internship" },
    { value: "New-Grad", label: "New grad", text: "Graduated in the last year or two" },
    { value: "Professional", label: "Working", text: "Have a job, maybe in another field" },
];

const FAMILIARITY = [
    { value: "None", label: "Brand new", text: "I don't really know what cybersecurity involves yet" },
    { value: "Some", label: "Know a little", text: "I've watched videos or taken an intro class" },
    { value: "Familiar", label: "Comfortable with the basics", text: "I know networking and Linux, and I've tried some tools" },
    { value: "Very-Familiar", label: "Experienced", text: "I've done CTFs, labs, or security work" },
];

const GOALS = [
    { value: "Internship", label: "Land an internship" },
    { value: "First-role", label: "Get my first job in the field" },
    { value: "Switch", label: "Switch into cybersecurity from another career" },
    { value: "Learning", label: "Just learn and see if I like it" },
];

const START_TRACK = { None: "it", Some: "network", Familiar: "security", "Very-Familiar": "security" };
const TRACK_PATH = { it: "/IT-Resources", network: "/Network-Resources", os: "/OS-Resources", security: "/Security-Resources", cloud: "/Cloud-Resources" };
const MAX_INTERESTS = 3;
const STEPS = 5;

function Option({ selected, onClick, label, text }) {
    return (
        <button type="button" onClick={onClick} aria-pressed={selected}
            className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${selected ? "border-[#00A6FB] bg-[#00A6FB]/10" : "border-white/10 bg-[#0B1220] hover:border-white/25"}`}>
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected ? "border-[#00A6FB] bg-[#00A6FB] text-[#09090B]" : "border-white/30"}`}>
                {selected && <Check size={13} strokeWidth={3} />}
            </span>
            <span>
                <span className="block font-SubHeading text-[#F9F4F4]">{label}</span>
                {text && <span className="mt-0.5 block font-Text text-sm text-[#9CA3AF]">{text}</span>}
            </span>
        </button>
    );
}

function WelcomePage() {
    const { user } = useUser();
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState({ status: "", campus: "", major: [], familiarity: "", interests: [], goal: "" });
    const [majorQuery, setMajorQuery] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [done, setDone] = useState(false);

    const set = (key, value) => setAnswers((a) => ({ ...a, [key]: value }));
    const toggleIn = (key, value, max) => setAnswers((a) => {
        const list = a[key];
        if (list.includes(value)) return { ...a, [key]: list.filter((x) => x !== value) };
        if (max && list.length >= max) return a;
        return { ...a, [key]: [...list, value] };
    });

    const majors = useMemo(() => {
        const q = majorQuery.trim().toLowerCase();
        return majorOptions.filter((o) => !q || o.label.toLowerCase().includes(q) || answers.major.includes(o.value));
    }, [majorQuery, answers.major]);

    const canContinue = [
        !!answers.status,
        true,
        !!answers.familiarity,
        true,
        !!answers.goal,
    ][step];

    const finish = async () => {
        setSaving(true);
        setError(null);
        const row = {
            clerk_user_id: user.id,
            username: user.username || user.fullName || user.firstName || "Unknown User",
            email: user.primaryEmailAddress?.emailAddress || "",
            cybersecurity_familiarity: answers.familiarity,
            career_goals: answers.goal,
        };
        if (answers.campus) row.cuny_campus = answers.campus;
        if (answers.major.length) row.major = answers.major;
        if (answers.interests.length) row.cybersecurity_interest = answers.interests;

        const { error: err } = await supabase.from("user_preferences").upsert(row, { onConflict: "clerk_user_id" });
        if (err) {
            setSaving(false);
            setError("We couldn't save your answers. Check your connection and try again.");
            return;
        }
        try {
            await user.update({ unsafeMetadata: { ...user.unsafeMetadata, currentStatus: answers.status, onboarded: true } });
        } catch {
            setSaving(false);
            setError("Almost there — we couldn't save your status. Try again.");
            return;
        }
        setSaving(false);
        setDone(true);
    };

    const skip = async () => {
        try {
            await user?.update({ unsafeMetadata: { ...user.unsafeMetadata, onboarded: true } });
        } catch {
            return navigate("/profile");
        }
        navigate("/profile");
    };

    const next = () => (step === STEPS - 1 ? finish() : setStep((s) => s + 1));

    if (done) {
        let trackId = START_TRACK[answers.familiarity] || "it";
        if (answers.interests.includes("cloud-security") && trackId === "security") trackId = "cloud";
        const track = learningTracks.find((t) => t.id === trackId);
        const goalLink = {
            Internship: { to: "/opportunities", icon: Briefcase, title: "Browse internships and scholarships", text: "Hand-checked programs plus federal student jobs, updated automatically." },
            "First-role": { to: "/opportunities", icon: Briefcase, title: "See entry-level opportunities", text: "Federal jobs and programs that take people early in their careers." },
            Switch: { to: "/cuny", icon: GraduationCap, title: "Look at CUNY certificates and degrees", text: "Short certificates and bootcamps built for career changers." },
            Learning: { to: "/events", icon: CalendarDays, title: "Go to a free event", text: "Meetups and talks are the easiest way to see what the field is like." },
        }[answers.goal];
        const cards = [
            { to: TRACK_PATH[trackId], icon: Map, title: `Start with ${track?.name}`, text: track?.goal || "Your first set of resources, in order." },
            goalLink,
            { to: "/forum", icon: MessageSquare, title: "Say hi in the forum", text: "Ask anything. Other CUNY students have been where you are." },
        ].filter(Boolean);

        return (
            <>
                <NavBar />
                <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                    <div className="mx-auto max-w-2xl px-4 sm:px-6">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 px-4 py-1 font-Text text-sm text-emerald-300">
                            <Sparkles size={16} /> You're all set
                        </span>
                        <h1 className="mt-4 font-Heading text-4xl">Here's where we'd start</h1>
                        <p className="mt-3 font-Text text-lg text-[#D1D5DB]">Based on your answers. You can change them anytime on your profile.</p>
                        <div className="mt-8 flex flex-col gap-4">
                            {cards.map(({ to, icon: Icon, title, text }, i) => (
                                <Link key={to + i} to={to} className="group flex items-start gap-4 rounded-2xl border border-white/10 bg-[#0B1220] p-5 transition hover:border-[#00A6FB]/60">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A6FB]/15 text-[#00A6FB]"><Icon size={20} /></span>
                                    <span className="flex-1">
                                        <span className="block font-SubHeading text-lg">{title}</span>
                                        <span className="mt-1 block font-Text text-sm text-[#9CA3AF]">{text}</span>
                                    </span>
                                    <ArrowRight size={18} className="mt-2 text-[#6B7280] transition group-hover:text-[#7DD3FC]" />
                                </Link>
                            ))}
                        </div>
                        <Link to="/profile" className="mt-8 inline-block font-Text text-sm text-[#9CA3AF] hover:text-[#F9F4F4]">Go to my profile →</Link>
                    </div>
                </main>
            </>
        );
    }

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <div className="mx-auto max-w-2xl px-4 sm:px-6">
                    <div className="flex items-center justify-between font-Text text-sm text-[#9CA3AF]">
                        <span>Question {step + 1} of {STEPS}</span>
                        <button onClick={skip} className="hover:text-[#F9F4F4]">Skip for now</button>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-[#00A6FB] transition-all duration-300" style={{ width: `${((step + 1) / STEPS) * 100}%` }} />
                    </div>

                    {step === 0 && (
                        <section className="mt-10">
                            <h1 className="font-Heading text-3xl sm:text-4xl">Welcome{user?.firstName ? `, ${user.firstName}` : ""}! What best describes you?</h1>
                            <p className="mt-2 font-Text text-[#9CA3AF]">Five quick questions so we can point you to the right place.</p>
                            <div className="mt-6 grid gap-3 sm:grid-cols-2">
                                {STATUS.map((o) => <Option key={o.value} {...o} selected={answers.status === o.value} onClick={() => set("status", o.value)} />)}
                            </div>
                        </section>
                    )}

                    {step === 1 && (
                        <section className="mt-10">
                            <h1 className="font-Heading text-3xl sm:text-4xl">Where do you go to school, and what do you study?</h1>
                            <p className="mt-2 font-Text text-[#9CA3AF]">Optional. Pick your campus and major, or skip this one.</p>
                            <label className="mt-6 flex flex-col gap-2">
                                <span className="font-SubHeading text-sm">Campus</span>
                                <select value={answers.campus} onChange={(e) => set("campus", e.target.value)}
                                    className="w-full rounded-lg border border-white/15 bg-[#0B1220] px-3 py-2.5 font-Text text-[#F9F4F4] focus:border-[#00A6FB] focus:outline-none">
                                    <option value="">Choose a campus</option>
                                    {campusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                                </select>
                            </label>
                            <div className="mt-6">
                                <span className="font-SubHeading text-sm">Major {answers.major.length > 0 && <span className="text-[#7DD3FC]">· {answers.major.length} selected</span>}</span>
                                <div className="relative mt-2">
                                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                                    <input value={majorQuery} onChange={(e) => setMajorQuery(e.target.value)} placeholder="Search majors"
                                        className="w-full rounded-lg border border-white/15 bg-[#0B1220] py-2.5 pl-9 pr-3 font-Text text-[#F9F4F4] placeholder:text-[#6B7280] focus:border-[#00A6FB] focus:outline-none" />
                                </div>
                                <div className="mt-3 flex max-h-48 flex-wrap gap-2 overflow-y-auto">
                                    {majors.map((o) => {
                                        const on = answers.major.includes(o.value);
                                        return (
                                            <button key={o.value} type="button" onClick={() => toggleIn("major", o.value)} aria-pressed={on}
                                                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-Text text-sm transition ${on ? "border-[#00A6FB] bg-[#00A6FB]/15 text-[#7DD3FC]" : "border-white/15 text-[#D1D5DB] hover:border-white/30"}`}>
                                                {on && <Check size={14} />}{o.label}
                                            </button>
                                        );
                                    })}
                                    {majors.length === 0 && <span className="font-Text text-sm text-[#9CA3AF]">No match. Pick "Other".</span>}
                                </div>
                            </div>
                        </section>
                    )}

                    {step === 2 && (
                        <section className="mt-10">
                            <h1 className="font-Heading text-3xl sm:text-4xl">How much do you know about cybersecurity?</h1>
                            <p className="mt-2 font-Text text-[#9CA3AF]">Be honest. This decides where we tell you to start.</p>
                            <div className="mt-6 flex flex-col gap-3">
                                {FAMILIARITY.map((o) => <Option key={o.value} {...o} selected={answers.familiarity === o.value} onClick={() => set("familiarity", o.value)} />)}
                            </div>
                        </section>
                    )}

                    {step === 3 && (
                        <section className="mt-10">
                            <h1 className="font-Heading text-3xl sm:text-4xl">What sounds interesting?</h1>
                            <p className="mt-2 font-Text text-[#9CA3AF]">Pick up to {MAX_INTERESTS}, or skip if you're not sure yet.</p>
                            <div className="mt-6 flex flex-wrap gap-2">
                                {interestOptions.map((o) => {
                                    const on = answers.interests.includes(o.value);
                                    const full = !on && answers.interests.length >= MAX_INTERESTS;
                                    return (
                                        <button key={o.value} type="button" onClick={() => toggleIn("interests", o.value, MAX_INTERESTS)} aria-pressed={on} disabled={full}
                                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-Text text-sm transition disabled:opacity-40 ${on ? "border-[#00A6FB] bg-[#00A6FB]/15 text-[#7DD3FC]" : "border-white/15 text-[#D1D5DB] hover:border-white/30"}`}>
                                            {on && <Check size={14} />}{o.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {step === 4 && (
                        <section className="mt-10">
                            <h1 className="font-Heading text-3xl sm:text-4xl">What do you want out of this?</h1>
                            <p className="mt-2 font-Text text-[#9CA3AF]">Pick the one that fits best right now.</p>
                            <div className="mt-6 flex flex-col gap-3">
                                {GOALS.map((o) => <Option key={o.value} {...o} selected={answers.goal === o.value} onClick={() => set("goal", o.value)} />)}
                            </div>
                        </section>
                    )}

                    {error && (
                        <div role="alert" className="mt-6 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 font-Text text-sm text-red-300">
                            <AlertTriangle size={18} /> {error}
                        </div>
                    )}

                    <div className="mt-10 flex items-center justify-between">
                        <button onClick={() => setStep((s) => s - 1)} disabled={step === 0 || saving}
                            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-Text text-[#D1D5DB] hover:text-[#F9F4F4] disabled:invisible">
                            <ArrowLeft size={18} /> Back
                        </button>
                        <button onClick={next} disabled={!canContinue || saving}
                            className="inline-flex items-center gap-2 rounded-full bg-[#00A6FB] px-6 py-2.5 font-Text font-semibold text-[#09090B] transition hover:bg-[#38BDF8] disabled:opacity-40">
                            {saving && <Loader2 className="animate-spin" size={18} />}
                            {step === STEPS - 1 ? (saving ? "Saving…" : "Finish") : (step === 1 || step === 3) && !(step === 1 ? answers.campus || answers.major.length : answers.interests.length) ? "Skip" : "Next"}
                            {!saving && <ArrowRight size={18} />}
                        </button>
                    </div>
                </div>
            </main>
        </>
    );
}

export default WelcomePage;
