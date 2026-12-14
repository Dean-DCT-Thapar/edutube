// Guards the signed-in pages on the server, before any of their code reaches the browser.
// The rules (which page needs which role) live in utils/pageGuard.js.
import { NextResponse } from 'next/server';
import { guardTarget, sessionFor } from './utils/pageGuard.js';
import { isHttpsRequest, setAccessCookie } from './utils/sessionCookies.js';

export async function middleware(request) {
    const { pathname, search } = request.nextUrl;
    const session = await sessionFor(request.cookies);

    // The backend could not answer: let the page load and decide for itself, rather than
    // sending a signed-in user to /login (which would send them straight back).
    const target = session.unavailable ? null : guardTarget(pathname, search, session.role);

    const response = target
        ? NextResponse.redirect(new URL(target, request.url))
        : NextResponse.next();
    if (session.mintedToken) {
        setAccessCookie(response, session.mintedToken, { secure: isHttpsRequest(request) });
    }
    return response;
}

export const config = {
    // Node, not Edge: it reads BACKEND_URL at run time, like the API routes.
    runtime: 'nodejs',
    matcher: [
        '/dashboard/:path*',
        '/profile/:path*',
        '/watchHistory/:path*',
        '/teacher-dashboard/:path*',
        '/admin-dashboard/:path*',
    ],
};
