// Server-side guard for the signed-in pages (run by src/middleware.js).
// Not signed in: /login?next=<this page>, so the page comes back after sign-in.
// Signed in with the wrong role: that role's own landing page.
// The role comes from the backend's /verify-auth on the access token, never from a cookie's name.
import { getBackendUrl } from './apiConfig.js';
import { loginHref, roleHome } from './loginRedirect.js';
import { accessCookieValue, mintAccessToken, REFRESH_COOKIE } from './sessionCookies.js';

// role: who may open the page. null: anyone signed in.
const RULES = [
    { prefix: '/admin-dashboard', role: 'admin' },
    { prefix: '/teacher-dashboard', role: 'teacher' },
    { prefix: '/dashboard', role: 'student' },
    { prefix: '/profile', role: 'student' },
    { prefix: '/watchHistory', role: null },
];

/** The rule for a path, or null if the page is public. */
export function pageRule(pathname) {
    return RULES.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`)) || null;
}

/**
 * Where to send a visitor instead of `path` (pathname + search), or null to let them in.
 * `role` is the signed-in user's role, or null when there is no session.
 */
export function guardTarget(pathname, search, role) {
    const rule = pageRule(pathname);
    if (!rule) return null;
    if (!role) return loginHref(pathname + (search || ''));
    if (rule.role === null || rule.role === role) return null;
    // An unknown role has no landing page; /browse is public, so this can't loop.
    return roleHome(role) || '/browse';
}

/**
 * What /verify-auth says about a token: { role } when valid, { signedOut: true } when the backend
 * rejects it (401/403), or { unavailable: true } when it can't answer.
 */
async function verifyToken(token, { fetchImpl, backendUrl }) {
    let res;
    try {
        res = await fetchImpl(`${backendUrl}/verify-auth`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
        });
    } catch {
        return { unavailable: true };
    }
    if (res.status === 401 || res.status === 403) return { signedOut: true };
    if (!res.ok) return { unavailable: true };
    const data = await res.json().catch(() => null);
    // `role` is the effective role: an admin or teacher viewing as a student counts as a student,
    // which is what the pages themselves check.
    return typeof data?.role === 'string' ? { role: data.role } : { unavailable: true };
}

/**
 * Who is asking for a guarded page. Resolves to { role, mintedToken?, unavailable? }:
 * role is null when there is no session. When the access cookie is missing or expired but the
 * refresh token is good, a new access token is minted (mintedToken) for the caller to set.
 * unavailable: the backend could not answer, so the caller should let the page decide.
 */
export async function sessionFor(cookies, { fetchImpl = fetch, backendUrl = getBackendUrl() } = {}) {
    const deps = { fetchImpl, backendUrl };
    const token = accessCookieValue(cookies);
    const first = token ? await verifyToken(token, deps) : { signedOut: true };
    if (!first.signedOut) return first.unavailable ? { role: null, unavailable: true } : { role: first.role };

    const refreshToken = cookies.get(REFRESH_COOKIE)?.value;
    if (!refreshToken) return { role: null };

    const minted = await mintAccessToken(refreshToken, deps);
    if (minted.status === 401 || minted.status === 403) return { role: null };
    if (minted.status !== 200) return { role: null, unavailable: true };

    const second = await verifyToken(minted.accessToken, deps);
    if (second.signedOut) return { role: null };
    if (second.unavailable) return { role: null, unavailable: true, mintedToken: minted.accessToken };
    return { role: second.role, mintedToken: minted.accessToken };
}
