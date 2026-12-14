'use client';
import StaffFrame from './shell/StaffFrame';

/** Admin pages: the shared app shell with the admin nav. */
export default function AdminLayout({ children, title, userName }) {
    return (
        <StaffFrame role="admin" title={title} userName={userName}>
            {children}
        </StaffFrame>
    );
}
