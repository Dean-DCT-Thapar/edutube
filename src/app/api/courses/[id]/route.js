import apiClient from '@/utils/apiClient';
import { NextResponse } from 'next/server';

export async function GET(request, { params }) {
  const { id } = await params;

  try {
    const response = await apiClient.get(`/api/courses/${encodeURIComponent(id)}`);
    return NextResponse.json(response.data);
  } catch (error) {
    // Pass "no such course" (404, or 400 for a bad id) through, so the page can say so.
    const status = error.response?.status;
    if (status === 404 || status === 400) {
      return NextResponse.json({ message: error.response.data?.message || 'Course not found' }, { status });
    }
    console.error('API Error:', error.message);
    return NextResponse.json({ message: 'Failed to load the course' }, { status: 500 });
  }
}
