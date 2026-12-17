import { NextResponse } from 'next/server';
import { forwardToBackend, jsonBody } from '@/utils/backendProxy';

/** The fields a save may carry (see the backend's POST /api/watch-history). */
export function saveBody(body) {
    const { lecture_id, progress, current_time, duration, restart } = body;
    return { lecture_id, progress, current_time, duration, restart };
}

// POST { lecture_id, progress, current_time?, duration?, restart? }: save where the student is.
export async function POST(request) {
    const body = await jsonBody(request);
    if (!body || typeof body !== 'object') {
        return NextResponse.json({ status: 400, message: 'A JSON body is required' }, { status: 400 });
    }
    return forwardToBackend(request, { method: 'POST', path: '/watch-history', body: saveBody(body) });
}

// GET: the student's watch history.
export async function GET(request) {
    return forwardToBackend(request, { path: '/watch-history' });
}
