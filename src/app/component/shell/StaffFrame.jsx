'use client'
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { verifyAuthOnce } from '@/utils/authStatus';
import AppShell from './AppShell';

/**
 * The frame of the teacher and admin pages: the shared AppShell with the role's nav, kept
 * light (no theme toggle) until those pages get their own redesign. The page contents keep
 * their old look and the old layouts' padding. `title` names the browser tab.
 */
export default function StaffFrame({ role, title, userName, children }) {
    const router = useRouter();

    useEffect(() => {
        if (title) document.title = `${title} · Thapar EduTube`;
    }, [title]);

    // In student view mode these pages are closed: back to the student side.
    useEffect(() => {
        verifyAuthOnce()
            .then((auth) => {
                if (auth?.viewMode?.active) {
                    toast('You are in student view mode');
                    router.replace('/dashboard');
                }
            })
            .catch(() => {
                // Best effort: the page's own auth check handles failures.
            });
    }, [router]);

    return (
        <AppShell role={role} theme="light" name={userName}>
            <div className="p-4 sm:p-6 lg:p-8">{children}</div>
        </AppShell>
    );
}
