'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import frontendApi from '@/utils/frontendApiClient';
import { isSignedOutError, verifyAuthOnce } from '@/utils/authStatus';
import { redirectToLogin, roleHome } from '@/utils/loginRedirect';

const SECTIONS = {
    resume: '/api/my-courses/continue',
    courses: '/api/my-courses',
    fresh: '/api/my-courses/new-lectures',
};

/**
 * The student home's three lists. `lists` is null while loading; then each of `resume`, `courses`
 * and `fresh` is an array, or null if that one failed. `retry` loads everything again.
 * Visitors go to sign in, teachers and admins to their own home.
 */
export default function useStudentHome() {
    const router = useRouter();
    const [lists, setLists] = useState(null);

    const load = useCallback(async (isCurrent = () => true) => {
        setLists(null);
        try {
            const { role } = await verifyAuthOnce();
            if (!isCurrent()) return;
            if (role !== 'student') {
                router.replace(roleHome(role) || '/');
                return;
            }
        } catch (error) {
            if (!isCurrent()) return;
            // Only "not signed in" goes to /login; it would send a signed-in student straight back.
            if (isSignedOutError(error)) redirectToLogin(router);
            else setLists({ resume: null, courses: null, fresh: null });
            return;
        }
        // Shown together, so a section never pushes down another one that is already being read.
        const names = Object.keys(SECTIONS);
        const results = await Promise.allSettled(names.map((name) => frontendApi.get(SECTIONS[name])));
        if (!isCurrent()) return;
        setLists(Object.fromEntries(names.map((name, i) => [
            name,
            Array.isArray(results[i].value) ? results[i].value : null,
        ])));
    }, [router]);

    useEffect(() => {
        let current = true;
        load(() => current);
        return () => { current = false; };
    }, [load]);

    return { lists, retry: () => load() };
}
