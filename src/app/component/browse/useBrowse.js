'use client';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import frontendApi from '@/utils/frontendApiClient';
import { appendNew, teachesSomething, withLatestLecture } from './browseText';

// Every matching course comes at once, so they can be sorted here; the rest comes in pages.
const LIMITS = { courses: 100, teachers: 6, lectures: 12 };

// The last list shown, kept for two minutes: coming back from a course shows it at once, sorted
// and as long as it was, so the browser can also return to the same place on the page.
const KEEP_MS = 2 * 60 * 1000;
let kept = null;
const recall = (query) => (kept?.query === query && Date.now() - kept.at < KEEP_MS ? kept : null);

// The public search. The signed-in one differs only in showing admins students, which Browse doesn't list.
async function searchPage(type, query, page) {
    const result = await frontendApi.search({ query, type, page, limit: LIMITS[type], filters: {}, sortBy: 'relevance' });
    const rows = result[type] ?? [];
    return {
        rows: type === 'teachers' ? rows.filter(teachesSomething) : rows,
        total: result.totalCount ?? rows.length,
        hasMore: Boolean(result.hasMore),
        page,
    };
}

async function fetchLists(query) {
    const allCourses = frontendApi.get('/api/courses/browse');
    if (!query) return { courses: { rows: await allCourses } };
    const [courses, teachers, lectures, all] = await Promise.all([
        ...Object.keys(LIMITS).map((type) => searchPage(type, query, 1)),
        // Only for the dates; the results are fine without them.
        allCourses.catch(() => []),
    ]);
    return { courses: { ...courses, rows: withLatestLecture(courses.rows, all) }, teachers, lectures };
}

/**
 * Every course, or with a `query` what the search finds. `lists` is null while loading; then
 * `courses` and, for a search, `teachers` and `lectures`, each { rows, total, hasMore }.
 * `showMore('lectures')` adds the next page. One query per mount: give the component a key.
 */
export default function useBrowse(query) {
    const [lists, setLists] = useState(() => recall(query)?.lists ?? null);
    const [view, setView] = useState(() => recall(query)?.view ?? { sort: query ? 'match' : 'updated', allCourses: false });
    const [failed, setFailed] = useState(false);
    const [loadingMore, setLoadingMore] = useState(null);

    const load = useCallback(async (isCurrent = () => true) => {
        setFailed(false);
        try {
            const next = await fetchLists(query);
            if (isCurrent()) setLists(next);
        } catch {
            if (isCurrent()) setFailed(true);
        }
    }, [query]);

    useEffect(() => {
        if (recall(query)) return undefined;
        let current = true;
        load(() => current);
        return () => { current = false; };
    }, [load, query]);

    useEffect(() => {
        if (lists) kept = { query, lists, view, at: Date.now() };
    }, [query, lists, view]);

    const showMore = async (type) => {
        setLoadingMore(type);
        try {
            const next = await searchPage(type, query, lists[type].page + 1);
            setLists((now) => ({ ...now, [type]: { ...next, rows: appendNew(now[type].rows, next.rows) } }));
        } catch {
            toast.error(`Couldn't load more ${type}. Try again.`);
        } finally {
            setLoadingMore(null);
        }
    };

    return { lists, failed, retry: () => load(), view, setView, showMore, loadingMore };
}
