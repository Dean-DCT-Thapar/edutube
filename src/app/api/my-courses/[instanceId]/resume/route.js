import { forwardToBackend, segment } from '@/utils/backendProxy';

// GET: { state, lecture, current_time }, where the caller resumes this course.
export async function GET(request, { params }) {
    const { instanceId } = await params;
    return forwardToBackend(request, { path: `/api/my-courses/${segment(instanceId)}/resume` });
}
