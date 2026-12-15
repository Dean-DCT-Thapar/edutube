// Search for anyone, signed in or not: the backend's public POST /search, which takes the same
// body and returns the same { teachers, courses, lectures, totalCount, hasMore, page, limit } as
// /api/advanced-search (minus anything only staff may see).
import { NextResponse } from 'next/server';
import apiClient from '@/utils/apiClient';
import { searchBody } from '@/utils/searchRequest';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid search request' }, { status: 400 });
  }

  try {
    const response = await apiClient.post('/search', searchBody(body));
    return NextResponse.json(response.data);
  } catch (error) {
    const status = error.response?.status;
    console.error('Search error:', status || error.message);
    if (status && status < 500) {
      return NextResponse.json({ message: error.response.data?.message || 'Search failed' }, { status });
    }
    return NextResponse.json({ message: 'Search failed' }, { status: 502 });
  }
}
