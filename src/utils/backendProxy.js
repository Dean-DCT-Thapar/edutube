// Forwarding a signed-in request from a Next API route to the backend. The backend's status and
// body come back unchanged (400/401/403/404...), so the browser client can refresh the session
// and retry on a 401; only a backend that can't be reached becomes a 502.
import { NextResponse } from 'next/server';
import apiClient from './apiClient';
import { getBackendUrl } from './apiConfig';
import { accessCookieValue, isHttpsRequest, mintAccessToken, REFRESH_COOKIE, setAccessCookie } from './sessionCookies';

/** The session's access token: the admin's when there is one, else the student's or teacher's. */
export function sessionToken(request) {
    return request.cookies.get('adminToken')?.value || request.cookies.get('accessToken')?.value || null;
}

/** A path segment from the URL, encoded so it can't reach another backend path. */
export const segment = (value) => encodeURIComponent(String(value ?? ''));

/**
 * Sends `method path` (a backend path, with any query) with the caller's token and answers with
 * the backend's status and body. No session: 401 without asking the backend.
 */
export async function forwardToBackend(request, { method = 'GET', path, body }) {
    const token = sessionToken(request);
    if (!token) {
        return NextResponse.json({ status: 401, message: 'No token found' }, { status: 401 });
    }
    try {
        const response = await apiClient.request({
            method,
            // Read per request: BACKEND_URL is a run-time setting.
            url: `${getBackendUrl()}${path}`,
            data: body,
            headers: { Authorization: `Bearer ${token}` },
        });
        return NextResponse.json(response.data ?? null, { status: response.status });
    } catch (error) {
        if (error.response) {
            const { status, data } = error.response;
            const payload = data && typeof data === 'object' ? data : { status, message: 'Request failed' };
            return NextResponse.json(payload, { status });
        }
        return NextResponse.json({ status: 502, message: 'The server could not be reached' }, { status: 502 });
    }
}

// What can go in a header. Cookies are URL-decoded, so a broken one can hold anything.
const SENDABLE = /^[\x21-\x7e]+$/;

/**
 * For the public routes that tell signed-in users more (teachers' emails): asks the backend with
 * the caller's login. A login it refuses is renewed with the refresh token, and the browser gets
 * the new access token; when that fails the caller is a guest. The answer depends on who asked,
 * so it is never cached. Any other failure is thrown (an axios error) for the route to answer.
 */
export async function forwardAsVisitor(request, { method = 'GET', path, params, body }) {
    const ask = (token) => apiClient.request({
        method,
        url: `${getBackendUrl()}${path}`,
        params,
        data: body,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    // The backend's answer, or null when there is no usable token or it refuses it.
    const askSignedIn = async (token) => {
        if (!token || !SENDABLE.test(token)) return null;
        try {
            return await ask(token);
        } catch (error) {
            if ([401, 403].includes(error.response?.status)) return null;
            throw error;
        }
    };

    let answer = await askSignedIn(accessCookieValue(request.cookies));
    let renewed = null;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    if (!answer && refreshToken) {
        const { accessToken } = await mintAccessToken(refreshToken);
        answer = await askSignedIn(accessToken);
        if (answer) renewed = accessToken;
    }
    answer ??= await ask(null);

    const response = NextResponse.json(answer.data, { headers: { 'Cache-Control': 'private, no-store' } });
    if (renewed) setAccessCookie(response, renewed, { secure: isHttpsRequest(request) });
    return response;
}

/** The JSON body of a request, or null when it isn't JSON. */
export async function jsonBody(request) {
    try {
        return await request.json();
    } catch {
        return null;
    }
}
