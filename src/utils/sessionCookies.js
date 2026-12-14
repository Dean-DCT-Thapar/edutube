// The access-token cookie: which name it goes under, and minting a new one from the refresh token.
// Shared by /api/refresh-token and the page guard (src/middleware.js), so both pick the same name.
import { getBackendUrl } from './apiConfig.js';

export const ADMIN_COOKIE = 'adminToken';
export const ACCESS_COOKIE = 'accessToken';
export const REFRESH_COOKIE = 'refreshToken';
export const ACCESS_MAX_AGE = 60 * 60 * 24; // 1 day, like the token itself

/** The cookie an access token belongs in: admins use adminToken (the admin API routes read only that). */
export function accessCookieName(role) {
    return role === 'admin' ? ADMIN_COOKIE : ACCESS_COOKIE;
}

/**
 * The role claim of an access token, or null. It does not check the signature, so only use it on
 * a token the backend has just handed us server-to-server, never on a cookie the browser sent.
 */
export function tokenRole(token) {
    if (typeof token !== 'string') return null;
    const payload = token.split('.')[1];
    if (!payload) return null;
    try {
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const json = JSON.parse(new TextDecoder().decode(bytes));
        return typeof json?.role === 'string' ? json.role : null;
    } catch {
        return null;
    }
}

/** The access cookie a request carries (adminToken wins, as in every API route), or null. */
export function accessCookieValue(cookies) {
    return cookies.get(ADMIN_COOKIE)?.value || cookies.get(ACCESS_COOKIE)?.value || null;
}

export function isHttpsRequest(request) {
    return request.headers.get('x-forwarded-proto') === 'https' || request.url.startsWith('https://');
}

/**
 * Puts a freshly minted access token in the cookie its role calls for and clears the other one,
 * so a stale cookie under the other name can never be picked up instead.
 */
export function setAccessCookie(response, token, { secure }) {
    const name = accessCookieName(tokenRole(token));
    const other = name === ADMIN_COOKIE ? ACCESS_COOKIE : ADMIN_COOKIE;
    const options = { httpOnly: true, secure, sameSite: 'lax', path: '/' };
    response.cookies.set(name, token, { ...options, maxAge: ACCESS_MAX_AGE });
    response.cookies.set(other, '', { ...options, maxAge: 0 });
    return name;
}

/**
 * Asks the backend for a new access token. Resolves to { status, accessToken?, message? }:
 * status 200 with the token, or the backend's error status (502 when it could not be reached).
 */
export async function mintAccessToken(refreshToken, { fetchImpl = fetch, backendUrl = getBackendUrl() } = {}) {
    let res;
    try {
        res = await fetchImpl(`${backendUrl}/api/auth/refresh-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: `${REFRESH_COOKIE}=${refreshToken}` },
            body: '{}',
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
        });
    } catch {
        return { status: 502, message: 'Unable to reach the auth service' };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        return { status: res.status, message: data?.message || 'Unable to refresh access token' };
    }
    if (!data?.accessToken) {
        return { status: 500, message: 'Refresh endpoint returned no access token' };
    }
    return { status: 200, accessToken: data.accessToken };
}
