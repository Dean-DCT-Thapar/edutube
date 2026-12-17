import { forwardToBackend } from '@/utils/backendProxy';

// GET ?limit=8: the "Continue watching" shelf, one resume lecture per course, newest first.
export async function GET(request) {
    return forwardToBackend(request, { path: `/api/my-courses/continue${request.nextUrl.search}` });
}
