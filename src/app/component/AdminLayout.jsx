'use client';
import StaffFrame from './shell/StaffFrame';
import { useLook } from './LookProvider';
import LegacyAdminLayout from '@/legacy/layout/LegacyAdminLayout';

/** Admin pages: the shared app shell with the admin nav (the old admin layout in the old look). */
export default function AdminLayout({ children, title, userName }) {
    if (useLook() !== 'new') {
        return (
            <LegacyAdminLayout title={title} userName={userName}>
                {children}
            </LegacyAdminLayout>
        );
    }
    return (
        <StaffFrame role="admin" title={title} userName={userName}>
            {children}
        </StaffFrame>
    );
}
