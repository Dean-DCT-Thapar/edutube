import { NextResponse } from 'next/server';
import { forwardAsVisitor, segment } from '@/utils/backendProxy';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    
    return await forwardAsVisitor(request, { path: `/api/teachers/${segment(id)}` });
  } catch (error) {
    // Not the error itself: it holds the caller's token.
    console.error('Teacher API error:', error.response?.status || error.message);
    
    if (error.response) {
      return NextResponse.json(
        { message: error.response.data.message || 'Failed to fetch teacher' },
        { status: error.response.status }
      );
    }
    
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
