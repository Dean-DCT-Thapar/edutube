import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import apiClient from '@/utils/apiClient';

const PERIODS = ['7d', '30d', '90d'];

/** The admin Analytics page's data: GET /api/admin/analytics/basic?period=7d|30d|90d. */
export async function GET(request) {
    const period = new URL(request.url).searchParams.get('period') || '30d';
    if (!PERIODS.includes(period)) {
        return NextResponse.json({ message: 'period must be 7d, 30d or 90d' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const adminToken = cookieStore.get('adminToken');
    if (!adminToken) {
        return NextResponse.json({ message: 'Admin authentication required' }, { status: 401 });
    }

    try {
        const response = await apiClient.get('/api/admin/analytics/basic', {
            params: { period },
            headers: { Authorization: `Bearer ${adminToken.value}` },
        });
        const result = NextResponse.json(response.data);
        result.headers.set('Cache-Control', 'no-store');
        return result;
    } catch (error) {
        console.error('Admin analytics API error:', error.message);
        return NextResponse.json(
            { message: error.response?.data?.message || 'Failed to load analytics' },
            { status: error.response?.status || 500 },
        );
    }
}
