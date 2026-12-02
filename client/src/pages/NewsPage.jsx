import { useMemo, useState } from "react";
import { ExternalLink, Newspaper, Search, X } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import news from "../data/generatedNews.json";

function isHttps(url) {
    try {
        return new URL(url).protocol === "https:";
    } catch {
        return false;
    }
}

function timeAgo(iso, now) {
    const mins = Math.max(0, Math.round((now - new Date(iso)) / 60000));
    if (mins < 60) return `${mins || 1} min ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs} hr${hrs === 1 ? "" : "s"} ago`;
    const days = Math.round(hrs / 24);
    if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function Meta({ item, now }) {
    return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-Text text-sm text-[#9CA3AF]">
            <span className="rounded-full bg-[#00A6FB]/15 px-2.5 py-0.5 text-[#7DD3FC]">{item.source_name}</span>
            <span>{item.kind}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={item.published}>{timeAgo(item.published, now)}</time>
        </span>
    );
}

function Featured({ item, now }) {
    return (
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="group block rounded-2xl border border-[#00A6FB]/30 bg-gradient-to-br from-[#0B1E33] via-[#0B1220] to-[#09090B] p-6 transition hover:border-[#00A6FB]/70 sm:p-8">
            <p className="font-SubHeading text-xs uppercase tracking-widest text-[#00A6FB]">Latest</p>
            <h2 className="mt-3 font-SubHeading text-2xl leading-snug text-[#F9F4F4] group-hover:text-[#7DD3FC] sm:text-3xl">{item.title}</h2>
            {item.summary && <p className="mt-3 max-w-3xl font-Text text-[#D1D5DB] line-clamp-3">{item.summary}</p>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <Meta item={item} now={now} />
                <span className="inline-flex items-center gap-1 font-Text text-[#7DD3FC]">Read on {item.source_name} <ExternalLink size={14} /></span>
            </div>
        </a>
    );
}

function Card({ item, now }) {
    return (
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0B1220] p-5 transition hover:-translate-y-0.5 hover:border-[#00A6FB]/50">
            <Meta item={item} now={now} />
            <h3 className="font-SubHeading text-lg leading-snug text-[#F9F4F4] group-hover:text-[#7DD3FC]">{item.title}</h3>
            {item.summary && <p className="font-Text text-sm text-[#9CA3AF] line-clamp-2">{item.summary}</p>}
            <span className="mt-auto inline-flex items-center gap-1 pt-1 font-Text text-sm text-[#7DD3FC]">Read article <ExternalLink size={13} /></span>
        </a>
    );
}

function NewsPage() {
    const [query, setQuery] = useState("");
    const [source, setSource] = useState("All");
    const now = useMemo(() => new Date(), []);

    const items = useMemo(() => (news.items || []).filter((i) => i.title && isHttps(i.url) && i.published), []);
    const sources = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.source_name)))], [items]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return items.filter((i) => (source === "All" || i.source_name === source) && (!q || `${i.title} ${i.summary || ""}`.toLowerCase().includes(q)));
    }, [items, query, source]);

    const [first, ...rest] = filtered;
    const updated = news.generated_at ? new Date(news.generated_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : null;

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-20 pt-28 text-[#F9F4F4]">
                <section className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div>
                            <h1 className="font-Heading text-4xl sm:text-5xl">Current News</h1>
                            <p className="mt-3 max-w-xl font-Text text-lg text-[#D1D5DB]">The latest cybersecurity headlines from trusted security news sites and researchers.</p>
                        </div>
                        {updated && <p className="font-Text text-sm text-[#6B7280]">Updated {updated}</p>}
                    </div>

                    <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">
                        <label className="relative flex-1">
                            <span className="sr-only">Search headlines</span>
                            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search headlines"
                                className="w-full rounded-full border border-white/10 bg-[#0B1220] py-2.5 pl-11 pr-4 font-Text text-[#F9F4F4] placeholder-[#6B7280] focus:border-[#00A6FB] focus:outline-none"
                            />
                        </label>
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Source">
                            {sources.map((s) => (
                                <button
                                    key={s}
                                    onClick={() => setSource(s)}
                                    aria-pressed={source === s}
                                    className={`rounded-full px-4 py-2 font-Text text-sm transition ${source === s ? "bg-[#00A6FB] text-[#09090B]" : "bg-white/5 text-[#D1D5DB] hover:bg-white/10"}`}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>

                    {(query || source !== "All") && (
                        <button onClick={() => { setQuery(""); setSource("All"); }} className="mt-4 inline-flex items-center gap-1 font-Text text-sm text-[#7DD3FC] hover:text-[#F9F4F4]">
                            <X size={14} /> Clear filters
                        </button>
                    )}

                    {first ? (
                        <>
                            <div className="mt-6"><Featured item={first} now={now} /></div>
                            {rest.length > 0 && (
                                <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                                    {rest.map((i) => <Card key={i.id} item={i} now={now} />)}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="mt-8 rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
                            <Newspaper size={40} className="mx-auto text-[#00A6FB]" />
                            <h2 className="mt-4 font-SubHeading text-2xl">{items.length ? "No headlines match your filters" : "Headlines are on their way"}</h2>
                            <p className="mt-2 font-Text text-[#9CA3AF]">{items.length ? "Try a different search or source." : "News is refreshed automatically several times a day."}</p>
                        </div>
                    )}

                    <p className="mt-12 font-Text text-sm text-[#6B7280]">
                        Headlines link to the original publishers. HIPE Cyber isn't affiliated with these sites.
                    </p>
                </section>
            </main>
            <Footer />
        </>
    );
}

export default NewsPage;
