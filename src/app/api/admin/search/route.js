import { NextResponse } from 'next/server';
import apiClient from '@/utils/apiClient';
import { getBackendUrl } from '@/utils/apiConfig';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * The admin search box: GET /api/admin/search?q= (2 to 100 characters). Admins only. The backend
 * checks the query and the login, and allows 120 searches a minute: its 400, 401, 403 and 429 come
 * back as they are, with Retry-After.
 */
export async function GET(request) {
    const token = request.cookies.get('adminToken')?.value;
    if (!token) {
        return NextResponse.json({ message: 'Admin authentication required' }, { status: 401, headers: NO_STORE });
    }

    try {
        const response = await apiClient.get(`${getBackendUrl()}/api/admin/search`, {
            params: { q: request.nextUrl.searchParams.get('q') ?? '' },
            headers: { Authorization: `Bearer ${token}` },
        });
        return NextResponse.json(response.data, { headers: NO_STORE });
    } catch (error) {
        if (!error.response) {
            return NextResponse.json({ message: 'The server could not be reached' }, { status: 502, headers: NO_STORE });
        }
        const { status, data, headers } = error.response;
        const retryAfter = headers?.['retry-after'];
        return NextResponse.json(
            { message: data?.message || 'Search failed' },
            { status, headers: { ...NO_STORE, ...(retryAfter ? { 'Retry-After': retryAfter } : {}) } },
        );
    }
}
