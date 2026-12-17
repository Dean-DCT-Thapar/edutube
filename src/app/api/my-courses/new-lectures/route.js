import { forwardToBackend } from '@/utils/backendProxy';

// GET ?limit=12: lectures added lately to the caller's enrolled courses.
export async function GET(request) {
    return forwardToBackend(request, { path: `/api/my-courses/new-lectures${request.nextUrl.search}` });
}
