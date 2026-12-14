'use client';
import StaffFrame from './shell/StaffFrame';

/** Teacher pages: the shared app shell with the teacher nav. */
export default function TeacherLayout({ children, title, userName }) {
    return (
        <StaffFrame role="teacher" title={title} userName={userName}>
            {children}
        </StaffFrame>
    );
}
