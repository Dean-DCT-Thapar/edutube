'use client'
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { shellRoleFor, systemPageHome } from '@/app/component/shell/systemPages';

// The 404, error and loading screens in the old look: no app shell, the old colours and fonts,
// the same words and way out as the redesign's (component/shell/SystemFrame.jsx).

/** A title, one line, and the way out (the area's home), with `action` (e.g. Try again) before it. */
export function LegacySystemMessage({ title, children, action }) {
    const home = systemPageHome(shellRoleFor(usePathname()));
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-16">
            <img src="/main-site-logo.svg" alt="EduTube Logo" className="h-10 w-auto mb-8" />
            <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 text-center">
                <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
                <p className="mt-3 text-gray-600">{children}</p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {action}
                    <Link
                        href={home.href}
                        className={action ? LEGACY_SECONDARY_BUTTON : LEGACY_PRIMARY_BUTTON}
                    >
                        {home.label}
                    </Link>
                </div>
            </div>
        </div>
    );
}

export const LEGACY_PRIMARY_BUTTON =
    'inline-flex items-center px-4 py-2 rounded-lg bg-primary-800 text-white text-sm font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 transition-colors duration-200';
export const LEGACY_SECONDARY_BUTTON =
    'inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-300 transition-colors duration-200';

/** The old pages' own loading spinner, on its own. */
export function LegacyLoading() {
    return (
        <div aria-busy="true" aria-live="polite" className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-700 mx-auto"></div>
                <p className="text-gray-600">Loading…</p>
            </div>
        </div>
    );
}
