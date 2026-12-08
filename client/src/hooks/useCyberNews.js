import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// The Daily Cyber News Bot (its code lives outside this repo) posts one
// The Hacker News story a day into the forum's news channel. The Current
// Events page reads those same forum posts.
export const NEWS_BOT_ID = 'system-bot';
export const NEWS_CHANNEL_ID = 'daily-cybersecurity-event';
const PAGE_SIZE = 9;

// A bot post looks like:
// Anything that doesn't match falls back to a generic title and the post time.
export function parseNewsPost(post) {
    const text = post.content ?? '';
    const title = text.match(/\*\*(.+?)\*\*/s)?.[1]?.trim();
    const url = text.match(/\]\((https?:\/\/[^)\s]+)\)/)?.[1];
    const summary = text
        .split('🔗')[0]
        .replace(/^\s*📰\s*\*\*.+?\*\*/s, '')
        .replace(/\s+/g, ' ')
        .trim();
    const published = text.match(/Published:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const date = published
        ? new Date(Number(published[3]), Number(published[1]) - 1, Number(published[2]))
        : new Date(post.created_at);

    return { id: post.id, title: title || 'Cybersecurity news', summary, url, date };
}

async function fetchNewsPage(from) {
    const { data, error } = await supabase
        .from('messages')
        .select('id, content, created_at')
        .eq('user_id', NEWS_BOT_ID)
        .eq('channel_id', NEWS_CHANNEL_ID)
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    return data;
}

// The bot sometimes posts the same article again the next day (usually when
// The Hacker News has nothing new), so show each article once: the newest post.
const articleKey = (post) => post.url || post.title || post.id;

function addNewStories(shown, rows) {
    const seen = new Set(shown.map(articleKey));
    const added = [];
    for (const post of rows.map(parseNewsPost)) {
        const key = articleKey(post);
        if (seen.has(key)) continue;
        seen.add(key);
        added.push(post);
    }
    return [...shown, ...added];
}

// Newest stories first, PAGE_SIZE at a time.
export function useCyberNews() {
    const [posts, setPosts] = useState([]);
    const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
    // Rows read so far. It can be more than posts.length, since repeats are hidden.
    const [nextOffset, setNextOffset] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreFailed, setLoadMoreFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let cancelled = false;
        setStatus('loading');

        fetchNewsPage(0)
            .then((rows) => {
                if (cancelled) return;
                setPosts(addNewStories([], rows));
                setNextOffset(rows.length);
                setHasMore(rows.length === PAGE_SIZE);
                setStatus('ready');
            })
            .catch((error) => {
                if (cancelled) return;
                console.error('Error fetching news:', error);
                setStatus('error');
            });

        return () => {
            cancelled = true;
        };
    }, [attempt]);

    async function loadMore() {
        if (loadingMore) return;
        setLoadingMore(true);
        setLoadMoreFailed(false);
        try {
            const rows = await fetchNewsPage(nextOffset);
            // A story posted since the first page shifts the offsets by one;
            // addNewStories skips the post that's already shown.
            setPosts((prev) => addNewStories(prev, rows));
            setNextOffset((n) => n + rows.length);
            setHasMore(rows.length === PAGE_SIZE);
        } catch (error) {
            console.error('Error fetching more news:', error);
            setLoadMoreFailed(true);
        } finally {
            setLoadingMore(false);
        }
    }

    return {
        posts,
        status,
        hasMore,
        loadingMore,
        loadMoreFailed,
        loadMore,
        retry: () => setAttempt((n) => n + 1),
    };
}
