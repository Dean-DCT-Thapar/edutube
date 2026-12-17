'use client';
import StaffFrame from './shell/StaffFrame';
import { useLook } from './LookProvider';
import LegacyTeacherLayout from '@/legacy/layout/LegacyTeacherLayout';

/** Teacher pages: the shared app shell with the teacher nav (the old teacher layout in the old look). */
export default function TeacherLayout({ children, title, userName }) {
    if (useLook() !== 'new') {
        return (
            <LegacyTeacherLayout title={title} userName={userName}>
                {children}
            </LegacyTeacherLayout>
        );
    }
    return (
        <StaffFrame role="teacher" title={title} userName={userName}>
            {children}
        </StaffFrame>
    );
}
