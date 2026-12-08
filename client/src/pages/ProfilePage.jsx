import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, ExternalLink, GraduationCap, Loader2, Map, Pencil, ShieldCheck, X } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { supabase } from "../lib/supabase";
import { learningTracks } from "../data/learningTracks";
import {
    campusOptions, careerGoalOptions, certOptions, experienceOptions, familiarityOptions, industryOptions,
    interestOptions, knowledgeOptions, labelFor, majorOptions, minorOptions, statusOptions,
} from "../data/profileOptions";

const STAFF_ROLES = ["user", "moderator", "admin"];
const LINKEDIN_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%.]+\/?$/;
const ROADMAP_KEY = "hipe-roadmap-progress-v1";

const EMPTY = {
    cuny_campus: "",
    major: [],
    minor: "",
    interested_industry: [],
    career_goals: "",
    technical_experience: "",
    technical_knowledge: "",
    cybersecurity_interest: [],
    cybersecurity_familiarity: "",
    certifications: [],
    linkedin_link: "",
    current_status: "",
};

const inputClass = "w-full rounded-lg border border-white/15 bg-[#0B1220] px-3 py-2.5 font-Text text-[#F9F4F4] focus:border-[#00A6FB] focus:outline-none";

function readRoadmapProgress() {
    try {
        const raw = JSON.parse(localStorage.getItem(ROADMAP_KEY) || "{}");
        return raw && typeof raw === "object" ? raw : {};
    } catch {
        return {};
    }
}

function Field({ label, hint, children }) {
    return (
        <label className="flex flex-col gap-2">
            <span className="font-SubHeading text-sm text-[#F9F4F4]">{label}</span>
            {children}
            {hint && <span className="font-Text text-xs text-[#9CA3AF]">{hint}</span>}
        </label>
    );
}

function SelectField({ label, value, options, onChange }) {
    return (
        <Field label={label}>
            <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
                <option value="">Not specified</option>
                {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
        </Field>
    );
}

function ChipGroup({ label, hint, options, value, onChange, scroll }) {
    const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-SubHeading text-sm text-[#F9F4F4]">
                {label} {value.length > 0 && <span className="text-[#7DD3FC]">· {value.length} selected</span>}
            </legend>
            <div className={`flex flex-wrap gap-2 ${scroll ? "max-h-44 overflow-y-auto rounded-lg border border-white/10 p-3" : ""}`}>
                {options.map((o) => {
                    const on = value.includes(o.value);
                    return (
                        <button key={o.value} type="button" onClick={() => toggle(o.value)} aria-pressed={on}
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-Text text-sm transition ${on ? "border-[#00A6FB] bg-[#00A6FB]/15 text-[#7DD3FC]" : "border-white/15 text-[#D1D5DB] hover:border-white/30"}`}>
                            {on && <Check size={14} />}{o.label}
                        </button>
                    );
                })}
            </div>
            {hint && <span className="font-Text text-xs text-[#9CA3AF]">{hint}</span>}
        </fieldset>
    );
}

function DetailRow({ label, children }) {
    return (
        <div className="flex flex-col gap-1 border-b border-white/5 py-3 sm:flex-row sm:gap-6">
            <dt className="w-56 shrink-0 font-Text text-sm text-[#9CA3AF]">{label}</dt>
            <dd className="font-Text text-[#F9F4F4]">{children}</dd>
        </div>
    );
}

function Chips({ values, options }) {
    if (!values?.length) return <span className="text-[#6B7280]">Not specified</span>;
    return (
        <div className="flex flex-wrap gap-2">
            {values.map((v) => <span key={v} className="rounded-full bg-white/5 px-3 py-1 text-sm text-[#D1D5DB]">{labelFor(options, v)}</span>)}
        </div>
    );
}

const show = (options, v) => (v ? labelFor(options, v) : <span className="text-[#6B7280]">Not specified</span>);

function ProfilePage() {
    const { user, isLoaded } = useUser();
    const [profile, setProfile] = useState(EMPTY);
    const [draft, setDraft] = useState(EMPTY);
    const [role, setRole] = useState("user");
    const [memberSince, setMemberSince] = useState(null);
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);
    const progress = useMemo(readRoadmapProgress, []);

    useEffect(() => {
        if (!isLoaded || !user) return;
        let cancelled = false;
        (async () => {
            const { data, error } = await supabase
                .from("user_preferences")
                .select("*")
                .eq("clerk_user_id", user.id)
                .maybeSingle();
            if (cancelled) return;
            if (error) setNotice({ type: "error", text: "We couldn't load your profile. Refresh to try again." });
            const legacyStatus = data?.user_role && !STAFF_ROLES.includes(data.user_role) ? data.user_role : "";
            const loaded = {
                cuny_campus: data?.cuny_campus || "",
                major: data?.major || [],
                minor: data?.minor || "",
                interested_industry: data?.interested_industry || [],
                career_goals: data?.career_goals || "",
                technical_experience: data?.technical_experience || "",
                technical_knowledge: data?.technical_knowledge || "",
                cybersecurity_interest: data?.cybersecurity_interest || [],
                cybersecurity_familiarity: data?.cybersecurity_familiarity || "",
                certifications: data?.certifications || [],
                linkedin_link: data?.linkedin_link || "",
                current_status: user.unsafeMetadata?.currentStatus || legacyStatus,
            };
            setProfile(loaded);
            setDraft(loaded);
            setRole(STAFF_ROLES.includes(data?.user_role) ? data.user_role : "user");
            setMemberSince(data?.created_at || user.createdAt || null);
            setLoadingProfile(false);
        })();
        return () => { cancelled = true; };
    }, [isLoaded, user]);

    const set = (key) => (value) => setDraft((d) => ({ ...d, [key]: value }));

    const filled = ["cuny_campus", "major", "career_goals", "current_status", "technical_experience", "cybersecurity_interest", "cybersecurity_familiarity"]
        .filter((k) => (Array.isArray(profile[k]) ? profile[k].length : profile[k])).length;
    const completion = Math.round((filled / 7) * 100);

    const startEdit = () => {
        setDraft(profile);
        setNotice(null);
        setEditing(true);
    };

    const cancelEdit = () => {
        setDraft(profile);
        setEditing(false);
        setNotice(null);
    };

    const save = async () => {
        const linkedin = draft.linkedin_link.trim();
        if (linkedin && !LINKEDIN_RE.test(linkedin)) {
            setNotice({ type: "error", text: "LinkedIn link should look like https://www.linkedin.com/in/your-name" });
            return;
        }
        setSaving(true);
        setNotice(null);

        const row = {
            clerk_user_id: user.id,
            username: user.username || user.fullName || user.firstName || "Unknown User",
            email: user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress || "",
            cuny_campus: draft.cuny_campus,
            major: draft.major,
            minor: draft.minor,
            interested_industry: draft.interested_industry,
            career_goals: draft.career_goals,
            technical_experience: draft.technical_experience,
            technical_knowledge: draft.technical_knowledge,
            cybersecurity_interest: draft.cybersecurity_interest,
            cybersecurity_familiarity: draft.cybersecurity_familiarity,
            certifications: draft.certifications,
            linkedin_link: linkedin,
        };

        const { error } = await supabase.from("user_preferences").upsert(row, { onConflict: "clerk_user_id" });
        if (error) {
            setSaving(false);
            setNotice({ type: "error", text: "Saving failed. Check your connection and try again." });
            return;
        }

        if (draft.current_status !== (user.unsafeMetadata?.currentStatus || "")) {
            try {
                await user.update({ unsafeMetadata: { ...user.unsafeMetadata, currentStatus: draft.current_status } });
            } catch {
                setSaving(false);
                setNotice({ type: "error", text: "Your profile saved, but your current status didn't. Try again." });
                return;
            }
        }

        const saved = { ...draft, linkedin_link: linkedin };
        setProfile(saved);
        setDraft(saved);
        setSaving(false);
        setEditing(false);
        setNotice({ type: "success", text: "Profile saved." });
    };

    const trackProgress = learningTracks.map((t) => {
        const done = t.resources.filter((r) => progress[r.id]).length;
        return { id: t.id, name: t.name, done, total: t.resources.length, pct: Math.round((done / t.resources.length) * 100) };
    });
    const totalDone = trackProgress.reduce((n, t) => n + t.done, 0);
    const totalAll = trackProgress.reduce((n, t) => n + t.total, 0);

    const since = memberSince ? new Date(memberSince).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;
    const name = user?.fullName || user?.firstName || user?.username || "Your profile";

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <section className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                        <div className="flex items-center gap-5">
                            {user?.imageUrl ? (
                                <img src={user.imageUrl} alt="" className="h-20 w-20 rounded-full border-2 border-[#00A6FB]/50 object-cover" />
                            ) : (
                                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#00A6FB]/15 font-Heading text-3xl text-[#00A6FB]">{name[0]}</div>
                            )}
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="font-Heading text-3xl">{name}</h1>
                                    {role !== "user" && (
                                        <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-Text text-xs uppercase tracking-wide ${role === "admin" ? "bg-red-500/15 text-red-300" : "bg-purple-500/15 text-purple-300"}`}>
                                            <ShieldCheck size={14} />{role}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 font-Text text-[#9CA3AF]">{user?.primaryEmailAddress?.emailAddress}</p>
                                <p className="mt-1 font-Text text-sm text-[#9CA3AF]">
                                    {[profile.current_status, profile.cuny_campus, since && `Member since ${since}`].filter(Boolean).join(" · ")}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {role === "admin" && (
                                <Link to="/admin" className="rounded-full border border-white/15 px-5 py-2.5 font-Text text-sm hover:border-white/30">Admin dashboard</Link>
                            )}
                            {!editing && (
                                <button onClick={startEdit} disabled={loadingProfile} className="inline-flex items-center gap-2 rounded-full bg-[#00A6FB] px-5 py-2.5 font-Text text-sm font-semibold text-[#09090B] transition hover:bg-[#38BDF8] disabled:opacity-50">
                                    <Pencil size={16} /> Edit profile
                                </button>
                            )}
                        </div>
                    </section>

                    {notice && (
                        <div role="status" className={`mt-6 flex items-center gap-2 rounded-xl border px-4 py-3 font-Text text-sm ${notice.type === "error" ? "border-red-500/40 bg-red-500/10 text-red-300" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"}`}>
                            {notice.type === "error" ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
                            {notice.text}
                        </div>
                    )}

                    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
                        <section className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-8">
                            {loadingProfile ? (
                                <div className="flex items-center justify-center gap-2 py-16 font-Text text-[#9CA3AF]"><Loader2 className="animate-spin" size={20} /> Loading your profile…</div>
                            ) : !editing ? (
                                <>
                                    <div className="flex items-end justify-between gap-4">
                                        <h2 className="font-SubHeading text-2xl">About you</h2>
                                        <span className="font-Text text-sm text-[#9CA3AF]">{completion}% complete</span>
                                    </div>
                                    {completion < 100 && (
                                        <p className="mt-2 font-Text text-sm text-[#9CA3AF]">Fill in the rest so we can point you to the right resources and opportunities.</p>
                                    )}
                                    <dl className="mt-4">
                                        <DetailRow label="CUNY campus">{show(campusOptions, profile.cuny_campus)}</DetailRow>
                                        <DetailRow label="Current status">{show(statusOptions, profile.current_status)}</DetailRow>
                                        <DetailRow label="Major"><Chips values={profile.major} options={majorOptions} /></DetailRow>
                                        <DetailRow label="Minor">{show(minorOptions, profile.minor)}</DetailRow>
                                        <DetailRow label="Career goal">{show(careerGoalOptions, profile.career_goals)}</DetailRow>
                                        <DetailRow label="Industries">{<Chips values={profile.interested_industry} options={industryOptions} />}</DetailRow>
                                        <DetailRow label="Hands-on experience">{show(experienceOptions, profile.technical_experience)}</DetailRow>
                                        <DetailRow label="Technical knowledge">{show(knowledgeOptions, profile.technical_knowledge)}</DetailRow>
                                        <DetailRow label="Security familiarity">{show(familiarityOptions, profile.cybersecurity_familiarity)}</DetailRow>
                                        <DetailRow label="Security interests"><Chips values={profile.cybersecurity_interest} options={interestOptions} /></DetailRow>
                                        <DetailRow label="Certifications"><Chips values={profile.certifications} options={certOptions} /></DetailRow>
                                        <DetailRow label="LinkedIn">
                                            {profile.linkedin_link ? (
                                                <a href={profile.linkedin_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-[#7DD3FC] hover:text-[#F9F4F4]">
                                                    {profile.linkedin_link.replace(/^https:\/\/(www\.)?/, "")} <ExternalLink size={14} />
                                                </a>
                                            ) : <span className="text-[#6B7280]">Not specified</span>}
                                        </DetailRow>
                                    </dl>
                                </>
                            ) : (
                                <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-8">
                                    <div>
                                        <h2 className="font-SubHeading text-2xl">Edit your profile</h2>
                                        <p className="mt-1 font-Text text-sm text-[#9CA3AF]">Everything here is optional.</p>
                                    </div>

                                    <div className="grid gap-5 sm:grid-cols-2">
                                        <SelectField label="CUNY campus" value={draft.cuny_campus} options={campusOptions} onChange={set("cuny_campus")} />
                                        <SelectField label="Current status" value={draft.current_status} options={statusOptions} onChange={set("current_status")} />
                                        <SelectField label="Minor" value={draft.minor} options={minorOptions} onChange={set("minor")} />
                                        <SelectField label="Career goal" value={draft.career_goals} options={careerGoalOptions} onChange={set("career_goals")} />
                                    </div>

                                    <ChipGroup label="Major" hint="Pick one, or more if you're double majoring." options={majorOptions} value={draft.major} onChange={set("major")} scroll />

                                    <div className="grid gap-5 sm:grid-cols-3">
                                        <SelectField label="Hands-on experience" value={draft.technical_experience} options={experienceOptions} onChange={set("technical_experience")} />
                                        <SelectField label="Technical knowledge" value={draft.technical_knowledge} options={knowledgeOptions} onChange={set("technical_knowledge")} />
                                        <SelectField label="Security familiarity" value={draft.cybersecurity_familiarity} options={familiarityOptions} onChange={set("cybersecurity_familiarity")} />
                                    </div>

                                    <ChipGroup label="Security interests" options={interestOptions} value={draft.cybersecurity_interest} onChange={set("cybersecurity_interest")} />
                                    <ChipGroup label="Industries you'd like to work in" options={industryOptions} value={draft.interested_industry} onChange={set("interested_industry")} scroll />
                                    <ChipGroup label="Certifications you hold" options={certOptions} value={draft.certifications} onChange={set("certifications")} scroll />

                                    <Field label="LinkedIn profile" hint="Optional. Example: https://www.linkedin.com/in/your-name">
                                        <input type="url" value={draft.linkedin_link} onChange={(e) => set("linkedin_link")(e.target.value)} placeholder="https://www.linkedin.com/in/your-name" className={inputClass} />
                                    </Field>

                                    <div className="flex flex-wrap gap-3 border-t border-white/10 pt-6">
                                        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#00A6FB] px-6 py-2.5 font-Text font-semibold text-[#09090B] transition hover:bg-[#38BDF8] disabled:opacity-50">
                                            {saving ? <Loader2 className="animate-spin" size={18} /> : <Check size={18} />}
                                            {saving ? "Saving…" : "Save changes"}
                                        </button>
                                        <button type="button" onClick={cancelEdit} disabled={saving} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-2.5 font-Text hover:border-white/30">
                                            <X size={18} /> Cancel
                                        </button>
                                    </div>
                                </form>
                            )}
                        </section>

                        <aside className="flex flex-col gap-6">
                            <section className="rounded-2xl border border-white/10 bg-[#0B1220] p-6">
                                <div className="flex items-center gap-2">
                                    <Map size={18} className="text-[#00A6FB]" />
                                    <h2 className="font-SubHeading text-lg">Roadmap progress</h2>
                                </div>
                                <p className="mt-1 font-Text text-sm text-[#9CA3AF]">{totalDone} of {totalAll} resources done</p>
                                <ul className="mt-4 flex flex-col gap-3">
                                    {trackProgress.map((t) => (
                                        <li key={t.id}>
                                            <div className="flex justify-between font-Text text-sm">
                                                <span className="text-[#D1D5DB]">{t.name}</span>
                                                <span className="text-[#9CA3AF]">{t.done}/{t.total}</span>
                                            </div>
                                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                                                <div className="h-full rounded-full bg-[#00A6FB]" style={{ width: `${t.pct}%` }} />
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                <Link to="/roadmaps" className="mt-5 inline-flex items-center gap-1 font-Text text-sm text-[#7DD3FC] hover:text-[#F9F4F4]">
                                    {totalDone ? "Keep going" : "Start a roadmap"} <ArrowRight size={14} />
                                </Link>
                                <p className="mt-3 font-Text text-xs text-[#6B7280]">Progress is saved in this browser.</p>
                            </section>

                            <section className="rounded-2xl border border-white/10 bg-[#0B1220] p-6">
                                <div className="flex items-center gap-2">
                                    <GraduationCap size={18} className="text-[#00A6FB]" />
                                    <h2 className="font-SubHeading text-lg">Next steps</h2>
                                </div>
                                <ul className="mt-4 flex flex-col gap-2 font-Text text-sm">
                                    <li><Link to="/events" className="text-[#D1D5DB] hover:text-[#7DD3FC]">Find an upcoming event →</Link></li>
                                    <li><Link to="/opportunities" className="text-[#D1D5DB] hover:text-[#7DD3FC]">Browse internships and scholarships →</Link></li>
                                    <li><Link to="/cuny" className="text-[#D1D5DB] hover:text-[#7DD3FC]">Explore CUNY cyber programs →</Link></li>
                                    <li><Link to="/forum" className="text-[#D1D5DB] hover:text-[#7DD3FC]">Ask a question in the forum →</Link></li>
                                    <li><Link to="/welcome" className="text-[#D1D5DB] hover:text-[#7DD3FC]">{user?.unsafeMetadata?.onboarded ? "Retake the 5 quick questions →" : "Answer 5 quick questions →"}</Link></li>
                                </ul>
                            </section>
                        </aside>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}

export default ProfilePage;
