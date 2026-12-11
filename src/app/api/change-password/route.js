import { NextResponse } from 'next/server';
import apiClient from '@/utils/apiClient';;
import { cookies } from 'next/headers';
import { getBackendUrl } from '@/utils/apiConfig';

export async function POST(request) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('adminToken') || cookieStore.get('accessToken');
        const refreshToken = cookieStore.get('refreshToken');

        if (!token) {
            return NextResponse.json({ status: 401, message: 'Please login to continue', meaning: 'No token found' }, { status: 401 });
        }

        const body = await request.json();
        const oldPassword = body.oldPassword || body.currentPassword;

        if (!oldPassword || !body.newPassword) {
            return NextResponse.json(
                { status: 400, message: 'Current and new password are required' },
                { status: 400 }
            );
        }

        await apiClient.post(`${getBackendUrl()}/change-password`, 
            {
                oldPassword,
                newPassword: body.newPassword,
            },
            {
                headers: {
                    Authorization: `Bearer ${token.value}`,
                    // The backend signs out every other session and keeps this one, which it
                    // recognises by its refresh token.
                    ...(refreshToken ? { Cookie: `refreshToken=${refreshToken.value}` } : {})
                }
            }
        );

        return NextResponse.json({ status: 200, message: "Password changed successfully" }, { status: 200 });

    } catch (error) {
        if (error.response) {
            return NextResponse.json(
                { status: error.response.status, message: error.response.data.message },
                { status: error.response.status }
            );
        }
        return NextResponse.json({ status: 500, message: error.message }, { status: 500 });
    }
}