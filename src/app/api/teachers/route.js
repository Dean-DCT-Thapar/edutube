import { NextResponse } from 'next/server';
import { forwardAsVisitor } from '@/utils/backendProxy';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '12';
    const search = searchParams.get('search') || '';
    
    const queryParams = new URLSearchParams({
      page,
      limit,
      ...(search && { search })
    });
    
    return await forwardAsVisitor(request, { path: `/api/teachers?${queryParams}` });
  } catch (error) {
    // Not the error itself: it holds the caller's token.
    console.error('Teachers API error:', error.response?.status || error.message);
    
    if (error.response) {
      return NextResponse.json(
        { message: error.response.data.message || 'Failed to fetch teachers' },
        { status: error.response.status }
      );
    }
    
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
