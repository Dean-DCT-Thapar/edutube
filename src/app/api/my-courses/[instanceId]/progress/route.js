import { forwardToBackend, segment } from '@/utils/backendProxy';

// GET: [{ lecture_id, progress, current_time, last_watched }] for one enrolled course (403 if not enrolled).
export async function GET(request, { params }) {
    const { instanceId } = await params;
    return forwardToBackend(request, { path: `/api/my-courses/${segment(instanceId)}/progress` });
}
