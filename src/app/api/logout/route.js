import { NextResponse } from 'next/server';
import apiClient from '@/utils/apiClient';;

export async function POST(request) {
    try {
        // Get tokens from cookies
        const accessToken = request.cookies.get('accessToken');
        const adminToken = request.cookies.get('adminToken');
        const refreshToken = request.cookies.get('refreshToken');

        // Use whichever token exists
        const token = adminToken || accessToken;

        if (token || refreshToken) {
            // The backend ends the session by revoking the refresh token, so pass it on.
            // It needs no valid access token, so this works after the access cookie expires.
            const headers = {};
            if (token) headers.Authorization = `Bearer ${token.value}`;
            if (refreshToken) headers.Cookie = `refreshToken=${refreshToken.value}`;
            try {
                await apiClient.post(`/logout`, {}, { headers });
            } catch (error) {
                // Still clear the cookies below, so the browser is signed out either way.
                console.error('Backend logout failed:', error.response?.status || error.message);
            }
        }

        // Create response
        const response = NextResponse.json(
            { success: true },
            { status: 200 }
        );

        // Clear both cookies with proper settings
        const isHttps = request.headers.get('x-forwarded-proto') === 'https' || 
                   request.url.startsWith('https://');

        const cookieOptions = {
            httpOnly: true,
            secure: isHttps,
            sameSite: 'lax',
            path: '/',
            maxAge: 0 // Delete cookie
        };

        response.cookies.set('accessToken', '', cookieOptions);
        response.cookies.set('adminToken', '', cookieOptions);
        response.cookies.set('refreshToken', '', cookieOptions);

        return response;
    } catch (error) {
        console.error('Logout error:', error);
        return NextResponse.json(
            { success: false, message: 'Logout failed' },
            { status: 500 }
        );
    }
} 