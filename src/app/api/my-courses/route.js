import { forwardToBackend } from '@/utils/backendProxy';

// GET: the caller's enrolled courses with lecture_count, watched_count and last_watched_at.
export async function GET(request) {
    return forwardToBackend(request, { path: '/api/my-courses' });
}
