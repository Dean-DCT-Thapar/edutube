import { forwardToBackend } from '@/utils/backendProxy';

// GET ?limit=5: the lectures watched most recently.
export async function GET(request) {
    const limit = request.nextUrl.searchParams.get('limit') || '5';
    return forwardToBackend(request, { path: `/watch-history/recent?limit=${encodeURIComponent(limit)}` });
}
