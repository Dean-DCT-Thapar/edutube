// Which sidebar entry a page belongs to (student, teacher and admin navs), and the little
// tiles for "Your courses".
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

/**
 * Teacher and admin navigation: groups shown with a separator between them (Log out follows
 * the last group). Only the frame is new; every entry opens the page the old menus opened.
 * `exact` entries light up on their own path only (an overview above its sub-pages).
 */
export const TEACHER_NAV = {
    home: '/teacher-dashboard',
    groups: [
        [
            { id: 'overview', href: '/teacher-dashboard', label: 'Overview', match: ['/teacher-dashboard'], exact: true },
            { id: 'courses', href: '/teacher-dashboard/instances', label: 'My courses', match: ['/teacher-dashboard/instances'] },
            { id: 'requests', href: '/teacher-dashboard/course-requests', label: 'Course requests', match: ['/teacher-dashboard/course-requests'] },
        ],
        [
            { id: 'settings', href: '/teacher-dashboard/settings', label: 'Settings', match: ['/teacher-dashboard/settings'] },
        ],
    ],
};

/** The mockup's admin nav (edutube#6), with the admin tools kept under a separator. */
export const ADMIN_NAV = {
    home: '/admin-dashboard',
    groups: [
        [
            { id: 'overview', href: '/admin-dashboard', label: 'Overview', match: ['/admin-dashboard'], exact: true },
            { id: 'analytics', href: '/admin-dashboard/analytics', label: 'Analytics', match: ['/admin-dashboard/analytics'] },
            {
                id: 'courses',
                href: '/admin-dashboard/course-templates',
                label: 'Courses',
                match: ['/admin-dashboard/course-templates', '/admin-dashboard/course-instances'],
            },
            { id: 'teachers', href: '/admin-dashboard/teachers', label: 'Teachers', match: ['/admin-dashboard/teachers'] },
            // The page lists every account (students, teachers, admins), so it keeps its name.
            { id: 'users', href: '/admin-dashboard/users', label: 'Users', match: ['/admin-dashboard/users'] },
            { id: 'requests', href: '/admin-dashboard/course-requests', label: 'Course requests', match: ['/admin-dashboard/course-requests'] },
        ],
        [
            { id: 'settings', href: '/admin-dashboard/settings', label: 'Settings', match: ['/admin-dashboard/settings'] },
            { id: 'cli-keys', href: '/admin-dashboard/cli-keys', label: 'CLI keys', match: ['/admin-dashboard/cli-keys'] },
            { id: 'monitoring', href: '/admin-dashboard/monitoring', label: 'Monitoring', match: ['/admin-dashboard/monitoring'] },
        ],
    ],
};

/** The nav for a role, or null for students (their sidebar has its own shape). */
export function staffNav(role) {
    if (role === 'teacher') return TEACHER_NAV;
    if (role === 'admin') return ADMIN_NAV;
    return null;
}

/** How the user menu names a role. */
export function roleLabel(role) {
    if (role === 'admin') return 'Administrator';
    if (role === 'teacher') return 'Teacher';
    if (role === 'student') return 'Student';
    return '';
}

function cleanPath(pathname) {
    return pathname.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
}

/** True when `pathname` is `prefix` itself or a page below it ("/teacher" matches "/teacher/4", not "/teachers"). */
export function pathMatches(pathname, prefix) {
    if (typeof pathname !== 'string' || !pathname) return false;
    const path = cleanPath(pathname);
    return path === prefix || path.startsWith(`${prefix}/`);
}

function itemMatches(item, pathname) {
    if (item.exact) return typeof pathname === 'string' && !!pathname && item.match.includes(cleanPath(pathname));
    return item.match.some((prefix) => pathMatches(pathname, prefix));
}

/** The id of the nav entry for this page, or null. */
export function activeNavId(pathname, items = [...STUDENT_NAV, ...STUDENT_FOOT_NAV]) {
    const hit = items.find((item) => itemMatches(item, pathname));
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
