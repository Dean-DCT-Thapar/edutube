import { forwardToBackend, segment } from '@/utils/backendProxy';

// GET: { progress, current_time } for one lecture (current_time is where to resume).
export async function GET(request, { params }) {
    const { lectureId } = await params;
    return forwardToBackend(request, { path: `/getVideoProgress/${segment(lectureId)}` });
}
