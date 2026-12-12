// Sending people to /login and back: /login?next=<path on this site>.
// Every target goes through safeInternalPath, so next= can never point off-site.
import { safeInternalPath } from './safeRedirect.js';

const ROLE_HOME = {
    student: '/dashboard',
    teacher: '/teacher-dashboard',
    admin: '/admin-dashboard',
};

/** The landing page for a role, or null for an unknown role. */
export function roleHome(role) {
    return Object.hasOwn(ROLE_HOME, role) ? ROLE_HOME[role] : null;
}

/**
 * `value` as a same-site path worth returning to after sign-in, or null.
 * Paths to /login itself are dropped so a next= never nests.
 */
export function safeNext(value) {
    const path = safeInternalPath(value);
    if (!path) return null;
    const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, '');
    return pathname === '/login' ? null : path;
}

/** The sign-in URL that comes back to `next` afterwards (plain /login if `next` is unusable). */
export function loginHref(next) {
    const path = safeNext(next);
    return path ? `/login?next=${encodeURIComponent(path)}` : '/login';
}

/** Where the browser is now, as path + query + hash (null on the server). */
export function currentPath() {
    if (typeof window === 'undefined') return null;
    const { pathname, search, hash } = window.location;
    return pathname + search + hash;
}

/**
 * Sends a visitor without a session to sign in, coming back to `next` (default: this page).
 * Only for "not signed in" (401). A signed-in user on the wrong page must go to
 * roleHome(role) instead: /login would send them straight back here.
 */
export function redirectToLogin(router, next = currentPath()) {
    router.push(loginHref(next));
}

/** Where to go once signed in: a safe ?next= from `search`, else the role's landing page. */
export function afterLoginPath(search, role) {
    const next = safeNext(new URLSearchParams(search || '').get('next'));
    return next || roleHome(role);
}
