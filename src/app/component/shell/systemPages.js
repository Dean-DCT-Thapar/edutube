// The 404, error and loading screens (src/app/not-found.js, error.js, loading.js) show inside
// the app shell. Which shell (student, teacher or admin) and where "back" goes depend only on
// the address, since those screens have no page of their own to ask.
// Pure helpers, tested in test/systemPages.test.mjs.
import { pathMatches } from './nav.js';

/** The shell a page at `pathname` lives in: 'admin', 'teacher' or 'student'. */
export function shellRoleFor(pathname) {
    if (pathMatches(pathname, '/admin-dashboard')) return 'admin';
    if (pathMatches(pathname, '/teacher-dashboard')) return 'teacher';
    return 'student';
}

/** The way out of a 404 or an error for that shell: { href, label }. */
export function systemPageHome(role) {
    if (role === 'admin') return { href: '/admin-dashboard', label: 'Go to Overview' };
    if (role === 'teacher') return { href: '/teacher-dashboard', label: 'Go to Overview' };
    return { href: '/browse', label: 'Browse courses' };
}
