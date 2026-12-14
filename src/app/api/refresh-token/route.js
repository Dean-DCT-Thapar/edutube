import { NextResponse } from 'next/server';
import { isHttpsRequest, mintAccessToken, REFRESH_COOKIE, setAccessCookie } from '@/utils/sessionCookies';

export async function POST(request) {
    const refreshCookie = request.cookies.get(REFRESH_COOKIE);
    if (!refreshCookie?.value) {
        return NextResponse.json(
            { status: 401, message: 'Refresh token not found' },
            { status: 401 }
        );
    }

    const minted = await mintAccessToken(refreshCookie.value);
    if (minted.status !== 200) {
        return NextResponse.json({ status: minted.status, message: minted.message }, { status: minted.status });
    }

    // The cookie follows the role in the new token, not whichever cookie the browser still had:
    // after the 24h adminToken expires, an admin must get adminToken back, not accessToken.
    const response = NextResponse.json({ success: true }, { status: 200 });
    setAccessCookie(response, minted.accessToken, { secure: isHttpsRequest(request) });
    return response;
}
