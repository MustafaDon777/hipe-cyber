import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { AlertTriangle, ArrowDown, Hash, Loader2, Search, Send, Trash2, X } from "lucide-react";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import { supabase } from "../lib/supabase";
import { useCurrentUserData } from "../hooks/useCurrentUserData";

const PAGE_SIZE = 50;
const MAX_LENGTH = 1000;
const GROUP_WINDOW_MS = 5 * 60 * 1000;
const MESSAGE_SELECT = "*, user_preferences:user_id ( user_role )";
const HIDDEN_CHANNELS = new Set(["daily-cybersecurity-event"]);
const HIDDEN_USERS = new Set(["system-bot"]);

const ROLE_STYLE = {
    admin: "text-red-300",
    moderator: "text-purple-300",
};

const visible = (m) => m && !HIDDEN_USERS.has(m.user_id);

function timeOf(ts) {
    return new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function dayLabel(ts) {
    const d = new Date(ts);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: d.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
    });
}

function ForumPage() {
    const { user, isLoaded } = useUser();
    const { currentUserData, isModerator, isMuted } = useCurrentUserData();
    const isBanned = !!currentUserData?.is_banned;

    const [channels, setChannels] = useState([]);
    const [channelsLoading, setChannelsLoading] = useState(true);
    const [channelsError, setChannelsError] = useState(false);
    const [activeChannelId, setActiveChannelId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [query, setQuery] = useState("");
    const [showJump, setShowJump] = useState(false);
    const [newBelow, setNewBelow] = useState(0);

    const listRef = useRef(null);
    const inputRef = useRef(null);
    const scrollMode = useRef("bottom");
    const prevHeight = useRef(0);
    const requestId = useRef(0);
    const userIdRef = useRef(null);
    userIdRef.current = user?.id;

    const activeChannel = channels.find((c) => c.id === activeChannelId);

    useEffect(() => {
        (async () => {
            const { data, error: err } = await supabase.from("channels").select("*").order("display_order", { ascending: true });
            setChannelsLoading(false);
            if (err) {
                setChannelsError(true);
                return;
            }
            const list = (data || []).filter((c) => !HIDDEN_CHANNELS.has(c.id));
            setChannels(list);
            const fromUrl = new URLSearchParams(window.location.search).get("channel");
            const start = list.find((c) => c.id === fromUrl) || list[0];
            if (start) setActiveChannelId(start.id);
        })();
    }, []);

    const selectChannel = (id) => {
        setActiveChannelId(id);
        setQuery("");
        const url = new URL(window.location.href);
        url.searchParams.set("channel", id);
        window.history.replaceState(null, "", url);
    };

    const fetchPage = useCallback(async (channelId, before) => {
        let q = supabase
            .from("messages")
            .select(MESSAGE_SELECT)
            .eq("channel_id", channelId)
            .order("created_at", { ascending: false })
            .limit(PAGE_SIZE);
        if (before) q = q.lt("created_at", before);
        return q;
    }, []);

    useEffect(() => {
        if (!activeChannelId) return;
        const id = ++requestId.current;
        setMessages([]);
        setError(null);
        setConfirmDeleteId(null);
        setNewBelow(0);
        setShowJump(false);
        setLoading(true);

        (async () => {
            const { data, error: err } = await fetchPage(activeChannelId);
            if (id !== requestId.current) return;
            setLoading(false);
            if (err) {
                setError("Couldn't load messages. Refresh to try again.");
                return;
            }
            scrollMode.current = "bottom";
            setMessages([...(data || [])].reverse().filter(visible));
            setHasMore((data || []).length === PAGE_SIZE);
        })();

        const sub = supabase
            .channel(`channel:${activeChannelId}`)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `channel_id=eq.${activeChannelId}` }, async (payload) => {
                if (HIDDEN_USERS.has(payload.new?.user_id)) return;
                const { data } = await supabase.from("messages").select(MESSAGE_SELECT).eq("id", payload.new.id).single();
                if (!visible(data) || id !== requestId.current) return;
                const el = listRef.current;
                const nearBottom = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 200;
                const mine = data.user_id === userIdRef.current;
                scrollMode.current = nearBottom || mine ? "bottom" : "none";
                if (!nearBottom && !mine) setNewBelow((n) => n + 1);
                setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
            })
            .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages", filter: `channel_id=eq.${activeChannelId}` }, (payload) => {
                scrollMode.current = "none";
                setMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
            })
            .subscribe();

        return () => {
            sub.unsubscribe();
        };
    }, [activeChannelId, fetchPage]);

    useLayoutEffect(() => {
        const el = listRef.current;
        if (!el) return;
        if (scrollMode.current === "bottom") {
            el.scrollTop = el.scrollHeight;
        } else if (scrollMode.current === "keep") {
            el.scrollTop = el.scrollHeight - prevHeight.current;
        }
        scrollMode.current = "none";
    }, [messages]);

    const onScroll = () => {
        const el = listRef.current;
        if (!el) return;
        const away = el.scrollHeight - el.scrollTop - el.clientHeight > 300;
        setShowJump(away);
        if (!away) setNewBelow(0);
    };

    const jumpToLatest = () => {
        const el = listRef.current;
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
        setNewBelow(0);
    };

    const loadOlder = async () => {
        if (loadingOlder || !hasMore || !messages.length) return;
        setLoadingOlder(true);
        const id = requestId.current;
        const { data, error: err } = await fetchPage(activeChannelId, messages[0].created_at);
        setLoadingOlder(false);
        if (id !== requestId.current) return;
        if (err) {
            setError("Couldn't load older messages.");
            return;
        }
        prevHeight.current = listRef.current?.scrollHeight || 0;
        scrollMode.current = "keep";
        setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            return [...[...(data || [])].reverse().filter((m) => visible(m) && !seen.has(m.id)), ...prev];
        });
        setHasMore((data || []).length === PAGE_SIZE);
    };

    const send = async () => {
        const content = draft.trim();
        if (!content || !user || !activeChannelId || sending || isBanned || isMuted) return;
        setSending(true);
        setError(null);
        const { error: err } = await supabase.from("messages").insert({
            channel_id: activeChannelId,
            user_id: user.id,
            user_name: user.fullName || user.username || "Anonymous",
            content: content.slice(0, MAX_LENGTH),
        });
        setSending(false);
        if (err) {
            setError("Your message didn't send. Try again.");
            return;
        }
        setDraft("");
        inputRef.current?.focus();
    };

    const deleteMessage = async (message) => {
        const own = message.user_id === user?.id;
        if (!own && !isModerator) return;
        setDeletingId(message.id);
        setError(null);
        const { error: err } = await supabase.from("messages").delete().eq("id", message.id);
        if (err) {
            setDeletingId(null);
            setError("Couldn't delete that message. Try again.");
            return;
        }
        if (!own) {
            await supabase.from("moderation_actions").insert({
                moderator_clerk_id: user.id,
                target_clerk_id: message.user_id,
                action_type: "delete_message",
                reason: "Message deleted by moderator",
                metadata: { message_id: message.id },
            });
        }
        scrollMode.current = "none";
        setMessages((prev) => prev.filter((m) => m.id !== message.id));
        setDeletingId(null);
        setConfirmDeleteId(null);
    };

    const onKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
        }
    };

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        const list = q ? messages.filter((m) => `${m.content} ${m.user_name}`.toLowerCase().includes(q)) : messages;
        return list.map((m, i) => {
            const prev = list[i - 1];
            const newDay = !prev || new Date(prev.created_at).toDateString() !== new Date(m.created_at).toDateString();
            const grouped = !newDay && prev && prev.user_id === m.user_id && new Date(m.created_at) - new Date(prev.created_at) < GROUP_WINDOW_MS;
            return { m, newDay, grouped };
        });
    }, [messages, query]);

    const blockedReason = isBanned
        ? "Your account has been banned, so you can read but not post."
        : isMuted
            ? `You're muted until ${new Date(currentUserData.muted_until).toLocaleString()}.`
            : null;

    return (
        <>
            <NavBar />
            <main className="min-h-screen bg-[#09090B] pb-16 pt-24 text-[#F9F4F4]">
                <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <header className="flex flex-col gap-1 pb-6">
                        <h1 className="font-Heading text-3xl sm:text-4xl">Forum</h1>
                        <p className="font-Text text-[#9CA3AF]">Ask questions and help other CUNY students. Pick a channel to get started.</p>
                    </header>

                    {channelsError ? (
                        <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 font-Text text-red-300">
                            <AlertTriangle size={18} /> The forum couldn't load. Refresh the page or try again later.
                        </div>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-[15rem_1fr]">
                            <label className="lg:hidden">
                                <span className="sr-only">Channel</span>
                                <select value={activeChannelId || ""} onChange={(e) => selectChannel(e.target.value)} disabled={channelsLoading}
                                    className="w-full rounded-xl border border-white/15 bg-[#0B1220] px-4 py-3 font-Text text-[#F9F4F4] focus:border-[#00A6FB] focus:outline-none">
                                    {channelsLoading && <option>Loading channels…</option>}
                                    {channels.map((c) => <option key={c.id} value={c.id}># {c.name}</option>)}
                                </select>
                            </label>

                            <nav aria-label="Channels" className="hidden lg:block">
                                <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#0B1220] p-2">
                                    <p className="px-3 pb-2 pt-2 font-SubHeading text-xs uppercase tracking-widest text-[#9CA3AF]">Channels</p>
                                    {channelsLoading && (
                                        <div className="flex items-center gap-2 px-3 py-2 font-Text text-sm text-[#9CA3AF]"><Loader2 className="animate-spin" size={16} /> Loading…</div>
                                    )}
                                    <ul className="flex flex-col gap-0.5">
                                        {channels.map((c) => {
                                            const active = c.id === activeChannelId;
                                            return (
                                                <li key={c.id}>
                                                    <button onClick={() => selectChannel(c.id)} aria-current={active ? "page" : undefined} title={c.description || c.name}
                                                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-Text transition ${active ? "bg-[#00A6FB]/15 text-[#F9F4F4]" : "text-[#9CA3AF] hover:bg-white/5 hover:text-[#F9F4F4]"}`}>
                                                        <Hash size={16} className={active ? "text-[#00A6FB]" : "text-[#4B5563]"} />
                                                        <span className="truncate">{c.name}</span>
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            </nav>

                            <section className="relative flex h-[calc(100vh-12rem)] min-h-[30rem] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0B1220]">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
                                    <div className="min-w-0">
                                        <h2 className="inline-flex items-center gap-1.5 font-SubHeading text-lg">
                                            <Hash size={18} className="text-[#00A6FB]" />{activeChannel?.name || "…"}
                                        </h2>
                                        {activeChannel?.description && <p className="truncate font-Text text-sm text-[#9CA3AF]">{activeChannel.description}</p>}
                                    </div>
                                    <div className="relative w-full sm:w-56">
                                        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                                        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search this channel" aria-label="Search this channel"
                                            className="w-full rounded-lg border border-white/10 bg-[#09090B] py-2 pl-9 pr-8 font-Text text-sm text-[#F9F4F4] placeholder:text-[#6B7280] focus:border-[#00A6FB] focus:outline-none" />
                                        {query && (
                                            <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#F9F4F4]"><X size={15} /></button>
                                        )}
                                    </div>
                                </div>

                                <div ref={listRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-3 py-3 sm:px-5">
                                    {hasMore && !query && (
                                        <div className="pb-3 text-center">
                                            <button onClick={loadOlder} disabled={loadingOlder} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 font-Text text-sm text-[#D1D5DB] hover:border-white/30 disabled:opacity-50">
                                                {loadingOlder && <Loader2 className="animate-spin" size={14} />} Load older messages
                                            </button>
                                        </div>
                                    )}

                                    {loading && (
                                        <div className="flex h-full items-center justify-center gap-2 font-Text text-[#9CA3AF]"><Loader2 className="animate-spin" size={20} /> Loading messages…</div>
                                    )}

                                    {!loading && !error && shown.length === 0 && (
                                        <div className="flex h-full flex-col items-center justify-center text-center font-Text text-[#9CA3AF]">
                                            {query ? (
                                                <p>No messages match "{query}".</p>
                                            ) : (
                                                <>
                                                    <p className="text-[#D1D5DB]">No messages in #{activeChannel?.name || "this channel"} yet.</p>
                                                    <p className="text-sm">Start the conversation.</p>
                                                </>
                                            )}
                                        </div>
                                    )}

                                    <ul>
                                        {shown.map(({ m, newDay, grouped }) => {
                                            const own = m.user_id === user?.id;
                                            const canDelete = own || isModerator;
                                            const role = m.user_preferences?.user_role;
                                            const name = m.user_name || "User";
                                            return (
                                                <li key={m.id}>
                                                    {newDay && (
                                                        <div className="my-4 flex items-center gap-3 font-Text text-xs text-[#6B7280]">
                                                            <span className="h-px flex-1 bg-white/10" />{dayLabel(m.created_at)}<span className="h-px flex-1 bg-white/10" />
                                                        </div>
                                                    )}
                                                    <div className={`group relative flex gap-3 rounded-lg px-2 hover:bg-white/[0.03] ${grouped ? "py-0.5" : "mt-2 py-1.5"}`}>
                                                        <div className="w-9 shrink-0">
                                                            {grouped ? (
                                                                <span className="hidden pt-1 text-right font-Text text-[10px] text-[#4B5563] group-hover:block">{timeOf(m.created_at)}</span>
                                                            ) : (
                                                                <div className={`flex h-9 w-9 items-center justify-center rounded-full font-SubHeading text-sm ${own ? "bg-[#00A6FB]/20 text-[#7DD3FC]" : "bg-white/10 text-[#D1D5DB]"}`}>
                                                                    {name[0]?.toUpperCase()}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            {!grouped && (
                                                                <div className="flex flex-wrap items-baseline gap-x-2">
                                                                    <span className={`font-Text text-sm font-semibold ${ROLE_STYLE[role] || "text-[#F9F4F4]"}`}>{name}</span>
                                                                    {ROLE_STYLE[role] && <span className={`font-Text text-xs ${ROLE_STYLE[role]}`}>{role}</span>}
                                                                    <span className="font-Text text-xs text-[#6B7280]">{timeOf(m.created_at)}</span>
                                                                </div>
                                                            )}
                                                            <p className="whitespace-pre-wrap break-words font-Text text-[15px] leading-relaxed text-[#D1D5DB]">{m.content}</p>
                                                        </div>
                                                        {canDelete && confirmDeleteId !== m.id && (
                                                            <button onClick={() => setConfirmDeleteId(m.id)} aria-label="Delete message"
                                                                className="absolute right-2 top-1 rounded-md p-1 text-[#6B7280] hover:bg-white/5 hover:text-red-400 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100">
                                                                <Trash2 size={14} />
                                                            </button>
                                                        )}
                                                        {confirmDeleteId === m.id && (
                                                            <span className="absolute right-2 top-1 inline-flex items-center gap-2 rounded-lg bg-[#09090B] px-2 py-1 font-Text text-xs shadow">
                                                                <span className="text-[#9CA3AF]">Delete?</span>
                                                                <button onClick={() => deleteMessage(m)} disabled={deletingId === m.id} className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 text-red-300 hover:bg-red-500/30">
                                                                    {deletingId === m.id && <Loader2 className="animate-spin" size={12} />} Yes
                                                                </button>
                                                                <button onClick={() => setConfirmDeleteId(null)} className="text-[#9CA3AF] hover:text-[#F9F4F4]">No</button>
                                                            </span>
                                                        )}
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>

                                {showJump && (
                                    <button onClick={jumpToLatest} className="absolute bottom-28 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#00A6FB] px-4 py-1.5 font-Text text-sm font-semibold text-[#09090B] shadow-lg hover:bg-[#38BDF8]">
                                        <ArrowDown size={15} /> {newBelow ? `${newBelow} new` : "Latest"}
                                    </button>
                                )}

                                {error && (
                                    <div className="flex items-center gap-2 border-t border-red-500/30 bg-red-500/10 px-5 py-2 font-Text text-sm text-red-300">
                                        <AlertTriangle size={16} /> {error}
                                    </div>
                                )}

                                <div className="border-t border-white/10 p-3 sm:p-4">
                                    {!isLoaded ? null : !user ? (
                                        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                                            <p className="font-Text text-sm text-[#9CA3AF]">Sign in to post.</p>
                                            <Link to="/sign-in" className="rounded-full bg-[#00A6FB] px-5 py-2 font-Text text-sm font-semibold text-[#09090B] hover:bg-[#38BDF8]">Sign in</Link>
                                        </div>
                                    ) : blockedReason ? (
                                        <div className="flex items-center gap-2 font-Text text-sm text-yellow-300"><AlertTriangle size={16} /> {blockedReason}</div>
                                    ) : (
                                        <>
                                            <div className="flex items-end gap-2">
                                                <textarea
                                                    ref={inputRef}
                                                    value={draft}
                                                    onChange={(e) => setDraft(e.target.value)}
                                                    onKeyDown={onKeyDown}
                                                    maxLength={MAX_LENGTH}
                                                    rows={1}
                                                    placeholder={`Message #${activeChannel?.name || "channel"}`}
                                                    disabled={!activeChannelId || sending}
                                                    className="max-h-40 min-h-[2.75rem] flex-1 resize-y rounded-xl border border-white/15 bg-[#09090B] px-4 py-2.5 font-Text text-[#F9F4F4] placeholder:text-[#6B7280] focus:border-[#00A6FB] focus:outline-none"
                                                />
                                                <button onClick={send} disabled={!draft.trim() || sending || !activeChannelId} aria-label="Send message"
                                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00A6FB] text-[#09090B] transition hover:bg-[#38BDF8] disabled:opacity-40">
                                                    {sending ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                                                </button>
                                            </div>
                                            {draft.length > MAX_LENGTH * 0.8 && (
                                                <p className={`mt-1 text-right font-Text text-xs ${draft.length >= MAX_LENGTH ? "text-red-300" : "text-[#9CA3AF]"}`}>{draft.length}/{MAX_LENGTH}</p>
                                            )}
                                        </>
                                    )}
                                </div>
                            </section>
                        </div>
                    )}
                </div>
            </main>
            <Footer />
        </>
    );
}

export default ForumPage;
