import { NextResponse } from 'next/server';
import { getBackendUrl } from '@/utils/apiConfig';
import { REFRESH_COOKIE, accessCookieValue, mintAccessToken } from '@/utils/sessionCookies';

// The backend gets the batch and at most a Bearer token. The headers are made here and nothing is
// copied from the request, so no cookie, address or browser string goes along.
async function sendBatch(body, token) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const answer = await fetch(`${getBackendUrl()}/api/analytics/events`, {
        method: 'POST',
        headers,
        body,
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
    });
    const retryAfter = answer.headers.get('Retry-After');
    return new NextResponse(answer.status === 204 ? null : await answer.text(), {
        status: answer.status,
        headers: {
            ...(answer.status === 204 ? {} : { 'Content-Type': 'application/json' }),
            ...(retryAfter ? { 'Retry-After': retryAfter } : {}),
        },
    });
}

const refused = (status) => status === 401 || status === 403;
const unreachable = () => NextResponse.json({ message: 'The server could not be reached' }, { status: 502 });

// POST: a batch from the visit recorder (src/lib/analytics.js), signed in or not. The contract is
// the backend's docs/analytics-events.md.
//
// An access token that ran out is renewed here, not by the browser: a beacon can't retry. The new
// token serves this batch only and is never set as a cookie. A batch can finish after the
// visitor has logged out, and must not sign them in again.
export async function POST(request) {
    try {
        const body = await request.text();
        const token = accessCookieValue(request.cookies);
        const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
        if (token) {
            const answer = await sendBatch(body, token);
            if (!refused(answer.status) || !refreshToken) return answer;
        }
        if (refreshToken) {
            const minted = await mintAccessToken(refreshToken);
            if (minted.status === 200) return await sendBatch(body, minted.accessToken);
            // Not known whose it is: the browser tries again later.
            if (!refused(minted.status)) return unreachable();
        }
        return await sendBatch(body, null);
    } catch {
        return unreachable();
    }
}
