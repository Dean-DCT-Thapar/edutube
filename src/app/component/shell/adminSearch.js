// What the admin search (SearchPalette.jsx) finds and where each result leads: pages are matched
// here from the admin nav; people, courses and lectures come from GET /api/admin/search.
// No React here; tested in test/adminSearch.test.mjs.
import { ADMIN_NAV, pathMatches } from './nav.js';

export const MIN_QUERY = 2;
export const MAX_QUERY = 100;
export const KEEP_MS = 60_000;
const PAGE_LIMIT = 5; // As many as the backend sends of each other kind.

const PAGES = ADMIN_NAV.groups.flat();
const ROLES = { admin: 'Admin', teacher: 'Teacher', student: 'Student' };
const INSTANCES = '/admin-dashboard/course-instances';

const join = (...parts) => parts.filter(Boolean).join(' · ');
const has = (text, q) => String(text ?? '').toLowerCase().includes(q.toLowerCase());

/** The query as it is searched: no spaces around it. */
export const cleanQuery = (value) => String(value ?? '').trim();

// One entry per kind: its heading, its key in the backend's answer, the fields the backend matches,
// and the row it becomes.
const KINDS = [
    {
        name: 'Users',
        from: 'users',
        fields: (u) => [u.name, u.email],
        row: (u) => ({
            key: `user-${u.id}`,
            title: u.name || u.email,
            sub: join(ROLES[u.role] ?? u.role, u.email),
            href: `/admin-dashboard/users?user=${encodeURIComponent(u.id)}`,
        }),
    },
    {
        name: 'Courses',
        from: 'course_templates',
        fields: (c) => [c.course_code, c.name],
        // A course has no page of its own: its instances are what the Courses page opens too.
        row: (c) => ({
            key: `course-${c.id}`,
            title: c.name,
            sub: c.course_code,
            href: `${INSTANCES}?template=${encodeURIComponent(c.id)}`,
        }),
    },
    {
        name: 'Course instances',
        from: 'course_instances',
        fields: (i) => [i.course_code, i.course_name, i.instance_name, i.teacher_name],
        row: (i) => ({
            key: `instance-${i.id}`,
            title: join(i.course_name, i.instance_name),
            sub: join(i.course_code, i.teacher_name, !i.is_active && 'not active'),
            href: `${INSTANCES}/${encodeURIComponent(i.id)}/chapters`,
        }),
    },
    {
        name: 'Lectures',
        from: 'lectures',
        fields: (l) => [l.title],
        row: (l) => ({
            key: `lecture-${l.id}`,
            title: l.title,
            sub: join(l.course_code, l.course_name),
            href: `${INSTANCES}/${encodeURIComponent(l.course_instance_id)}/lectures`,
            // The lectures page lists one chapter at a time: see createAdminSearch().hrefFor.
            lecture: { id: l.id, instanceId: l.course_instance_id },
        }),
    },
];

/** The admin pages whose name has `query` in it; all of them for an empty query. */
export function matchPages(query) {
    const q = cleanQuery(query);
    const pages = q ? PAGES.filter((page) => has(page.label, q)).slice(0, PAGE_LIMIT) : PAGES;
    return pages.map((page) => ({ key: `page-${page.id}`, title: page.label, sub: '', href: page.href }));
}

/**
 * The palette's groups, empty ones left out. `data` is a backend answer, maybe the one for the query
 * before this one: only what matches `query` too is shown, so the list narrows while the next loads.
 */
export function resultGroups(query, data) {
    const q = cleanQuery(query);
    const found = data && q.length >= MIN_QUERY
        ? KINDS.map(({ name, from, fields, row }) => ({
            name,
            items: (data[from] ?? []).filter((item) => fields(item).some((field) => has(field, q))).map(row),
        }))
        : [];
    return [{ name: 'Pages', items: matchPages(q) }, ...found].filter((group) => group.items.length);
}

/** `text` cut around the first match: [before, match, after]; the match is '' when there is none. */
export function markParts(text, query) {
    const value = String(text ?? '');
    const q = cleanQuery(query);
    const at = q ? value.toLowerCase().indexOf(q.toLowerCase()) : -1;
    return at < 0 ? [value, '', ''] : [value.slice(0, at), value.slice(at, at + q.length), value.slice(at + q.length)];
}

/** The key of the row `step` rows from the current one, going round at the ends. */
export function moveKey(items, key, step) {
    if (!items.length) return null;
    const at = Math.max(0, items.findIndex((item) => item.key === key));
    return items[(at + step + items.length) % items.length].key;
}

/**
 * The course pages read ?template= and ?chapterId= once, when they open. So from such a page to
 * itself with another query, only a full load shows the result.
 */
export function needsFullLoad(pathname, href) {
    const [path, query] = href.split('?');
    return !!query && path === pathname && pathMatches(path, INSTANCES);
}

/** A failed search; `kind` is 'limited' (429), 'signed-out' (401, 403) or 'failed'. */
export class SearchError extends Error {
    constructor(kind) {
        super(`Admin search: ${kind}`);
        this.kind = kind;
    }
}

function errorKind(status) {
    if (status === 429) return 'limited';
    return status === 401 || status === 403 ? 'signed-out' : 'failed';
}

/**
 * The palette's requests. `fetch` and `refresh` (renews an expired login) are passed in for tests.
 * Answers are kept for a minute, in memory only.
 */
export function createAdminSearch({ fetch, refresh, now = Date.now }) {
    const kept = new Map(); // lower-case query -> { at, data }

    async function getJson(url, signal) {
        const ask = () => fetch(url, { signal, credentials: 'include' });
        let response = await ask();
        // 401: the login's cookie has run out. 403: the backend refused the login in it.
        if (response.status === 401 || response.status === 403) {
            const renewed = await refresh().then(() => true, () => false);
            signal?.throwIfAborted();
            if (renewed) response = await ask();
        }
        if (!response.ok) throw new SearchError(errorKind(response.status));
        return response.json();
    }

    /** The kept answer for a query, or null. */
    function peek(query) {
        const hit = kept.get(cleanQuery(query).toLowerCase());
        return hit && now() - hit.at < KEEP_MS ? hit.data : null;
    }

    /** Asks the backend; rejects with a SearchError, or an AbortError once `signal` is aborted. */
    async function search(query, signal) {
        const q = cleanQuery(query);
        const data = peek(q) ?? await getJson(`/api/admin/search?q=${encodeURIComponent(q)}`, signal).catch((error) => {
            signal?.throwIfAborted();
            throw error instanceof SearchError ? error : new SearchError('failed');
        });
        for (const [key, { at }] of kept) if (now() - at >= KEEP_MS) kept.delete(key);
        if (!peek(q)) kept.set(q.toLowerCase(), { at: now(), data });
        return data;
    }

    /**
     * Where a row leads. The search does not say which chapter a lecture is in, so that is looked up
     * first; without an answer the course's lectures page opens, to pick the chapter there.
     */
    async function hrefFor(item, signal) {
        if (!item.lecture) return item.href;
        const { id, instanceId } = item.lecture;
        try {
            // The same limit as the lectures page itself uses.
            const data = await getJson(`/api/admin/course-instances/${encodeURIComponent(instanceId)}/lectures?limit=1000`, signal);
            const chapterId = data?.lectures?.find((lecture) => lecture.id === id)?.chapter_id;
            return chapterId ? `${item.href}?chapterId=${encodeURIComponent(chapterId)}` : item.href;
        } catch {
            return item.href;
        }
    }

    return { peek, search, hrefFor };
}
