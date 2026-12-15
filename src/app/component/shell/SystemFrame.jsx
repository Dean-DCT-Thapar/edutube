'use client'
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AppShell from './AppShell';
import { shellRoleFor, systemPageHome } from './systemPages';

/**
 * The frame of the 404, error and loading screens: the app shell of the area the address is in
 * (student, or the light teacher/admin shell), with direction A's colours in the content.
 */
export default function SystemFrame({ children }) {
    const role = shellRoleFor(usePathname());
    return (
        <AppShell role={role} theme={role === 'student' ? undefined : 'light'} legacy={false}>
            {children}
        </AppShell>
    );
}

/**
 * A short message in the middle of the content: a title, one line, and the way out (the area's
 * home), with `action` (e.g. Try again) before it.
 */
export function SystemMessage({ title, children, action }) {
    const home = systemPageHome(shellRoleFor(usePathname()));
    return (
        <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center sm:py-24">
            <h1 className="text-2xl font-semibold text-text">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-text-2">{children}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {action}
                <Link href={home.href} className={`a-btn ${action ? 'a-btn-secondary' : 'a-btn-primary'}`}>
                    {home.label}
                </Link>
            </div>
        </div>
    );
}
