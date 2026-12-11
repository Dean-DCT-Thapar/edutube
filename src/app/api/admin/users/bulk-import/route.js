import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getBackendUrl } from '@/utils/apiConfig';

export async function POST(request) {
    try {
        const cookieStore = await cookies();
        const adminToken = cookieStore.get('adminToken');

        if (!adminToken) {
            console.log('No admin token found in cookies');
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();

        console.log('Bulk importing students:', body?.students?.length ?? 0, 'rows');

        const response = await fetch(`${getBackendUrl()}/api/admin/users/bulk-import`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${adminToken.value}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });

        // Pass the backend payload straight through — the import summary and the
        // per-row validation errors are the whole point of this endpoint.
        const data = await response.json().catch(() => null);

        if (!response.ok) {
            console.error('Backend bulk import failed:', response.status, data?.message);
            return NextResponse.json(
                data ?? { message: 'Failed to import students' },
                { status: response.status }
            );
        }

        return NextResponse.json(data);

    } catch (error) {
        console.error('Error in bulk import API route:', error);
        return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
    }
}
