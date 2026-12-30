import { NextResponse } from 'next/server';
import { forwardAsVisitor } from '@/utils/backendProxy';

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const query = searchParams.get('q') || '';
        const limit = searchParams.get('limit') || '5';

        return await forwardAsVisitor(request, { path: '/quick-search', params: { query, limit } });
    } catch (error) {
        // Not the error itself: it holds the caller's token.
        console.error('Quick search error:', error.response?.status || error.message);
        return NextResponse.json(
            { suggestions: [] },
            { status: 200 } // Return empty suggestions instead of error
        );
    }
}
