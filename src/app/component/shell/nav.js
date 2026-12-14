// Which sidebar entry a page belongs to, and the little tiles for "Your courses".
// Pure helpers, tested in test/shellNav.test.mjs.

/** Student navigation. `match` lists the path prefixes that light the entry up. */
export const STUDENT_NAV = [
    { id: 'home', href: '/dashboard', label: 'Home', match: ['/dashboard'] },
    { id: 'browse', href: '/browse', label: 'Browse', match: ['/browse'] },
    { id: 'teachers', href: '/teachers', label: 'Teachers', match: ['/teachers', '/teacher'] },
    { id: 'history', href: '/watchHistory', label: 'History', match: ['/watchHistory'], signedInOnly: true },
];

export const STUDENT_FOOT_NAV = [
    { id: 'profile', href: '/profile', label: 'Profile', match: ['/profile', '/confirmPassword'], signedInOnly: true },
];

/** True when `pathname` is `prefix` itself or a page below it ("/teacher" matches "/teacher/4", not "/teachers"). */
export function pathMatches(pathname, prefix) {
    if (typeof pathname !== 'string' || !pathname) return false;
    const path = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
    return path === prefix || path.startsWith(`${prefix}/`);
}

/** The id of the nav entry for this page, or null. */
export function activeNavId(pathname, items = [...STUDENT_NAV, ...STUDENT_FOOT_NAV]) {
    const hit = items.find((item) => item.match.some((prefix) => pathMatches(pathname, prefix)));
    return hit ? hit.id : null;
}

const COURSE_PAGES = ['/course-overview', '/course_page'];

/** The course instance id a course page shows (overview or lecture), or null. */
export function activeCourseId(pathname) {
    if (typeof pathname !== 'string') return null;
    for (const base of COURSE_PAGES) {
        if (pathMatches(pathname, base)) {
            const id = pathname.slice(base.length + 1).split(/[/?#]/, 1)[0];
            return id ? decodeURIComponent(id) : null;
        }
    }
    return null;
}

const SMALL_WORDS = /^(to|of|and|the|in|for|a|an|&)$/i;

/**
 * Two letters for a course tile: the initials of the first two real words of the name
 * ("Data Structures" -> "DS", "Introduction to Algorithms" -> "IA"), else the code's letters.
 */
export function courseMonogram(name, code) {
    const words = String(name ?? '')
        .split(/[\s\-_/]+/)
        .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
        .filter((w) => w && !SMALL_WORDS.test(w));
    if (words.length) return (words[0][0] + (words[1]?.[0] ?? '')).toUpperCase();
    const letters = String(code ?? '').replace(/[^\p{L}\p{N}]/gu, '');
    return letters.slice(0, 2).toUpperCase() || '?';
}

/** Muted tile colours, as in the mockups; a course keeps its colour by id. */
export const COURSE_TINTS = ['#dfe6f0', '#ece9e3', '#e3e8e4', '#efe3e1'];

export function courseTint(id) {
    const n = Math.abs(Number.parseInt(id, 10));
    return COURSE_TINTS[(Number.isFinite(n) ? n : 0) % COURSE_TINTS.length];
}

/** The sidebar's course list from get-user-data's enrolled_courses, in a stable order. */
export function sidebarCourses(enrolled) {
    if (!Array.isArray(enrolled)) return [];
    return enrolled
        .filter((c) => c && c.course_instance_id != null && c.course_name)
        .map((c) => ({
            id: String(c.course_instance_id),
            name: c.course_name,
            code: c.course_code || '',
            href: `/course-overview/${encodeURIComponent(c.course_instance_id)}`,
            monogram: courseMonogram(c.course_name, c.course_code),
            tint: courseTint(c.course_instance_id),
        }));
}

/** Where the top bar's search goes: Browse runs it (an empty search just opens Browse). */
export function searchHref(query) {
    const q = String(query ?? '').trim();
    return q ? `/browse?q=${encodeURIComponent(q)}` : '/browse';
}
