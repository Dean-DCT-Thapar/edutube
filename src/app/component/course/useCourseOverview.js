'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import frontendApi from '@/utils/frontendApiClient';
import { API_ENDPOINTS } from '@/utils/apiConfig';
import { isSignedOutError, verifyAuthOnce } from '@/utils/authStatus';
import { courseLoadFailure } from '@/utils/courseContent';
import { redirectToLogin } from '@/utils/loginRedirect';
import { lectureHref } from '../cards/cardText';
import { courseFromChapters, courseFromList } from './courseText';

async function fetchCourse(courseId) {
    const chapters = await frontendApi.get(`/api/courses/${courseId}`);
    if (chapters.length) return { course: courseFromChapters(chapters), chapters };
    // It exists but has no chapters, and the chapters are what carry the course's name.
    return { course: courseFromList(await frontendApi.get('/api/courses/browse'), courseId), chapters };
}

/** Not being enrolled is the progress endpoint's 403, so one answer decides both. */
async function fetchStudent(courseId) {
    try {
        await verifyAuthOnce();
    } catch (error) {
        if (isSignedOutError(error)) return { kind: 'guest' };
        throw error;
    }
    const [rows, resume] = await Promise.all([
        frontendApi.get(`/api/my-courses/${courseId}/progress`).catch((error) => {
            if (error.status === 403) return null;
            throw error;
        }),
        frontendApi.get(`/api/my-courses/${courseId}/resume`),
    ]);
    if (!rows) return { kind: 'visitor', resume };
    return { kind: 'enrolled', resume, rows: new Map(rows.map((row) => [row.lecture_id, row])) };
}

/**
 * A course page's data. `page` is null while loading, then { course, chapters } or { failure }
 * ('missing' or 'failed'). `student` is null while loading, then { kind }: 'guest', 'visitor'
 * (signed in, not enrolled), 'enrolled' (with `rows`, by lecture id) or 'failed'. The last two
 * signed-in kinds also have `resume`, the backend's pick of the lecture to open.
 * One course per mount: give the component a key.
 */
export default function useCourseOverview(courseId) {
    const router = useRouter();
    const [page, setPage] = useState(null);
    const [student, setStudent] = useState(null);
    const [busy, setBusy] = useState(false);

    const loadPage = useCallback(async (isCurrent = () => true) => {
        setPage(null);
        const next = await fetchCourse(courseId).catch((error) => ({ failure: courseLoadFailure(error) }));
        if (isCurrent()) setPage(next);
    }, [courseId]);

    const loadStudent = useCallback(async (isCurrent = () => true) => {
        setStudent(null);
        const next = await fetchStudent(courseId).catch(() => ({ kind: 'failed' }));
        if (isCurrent()) setStudent(next);
    }, [courseId]);

    useEffect(() => {
        let current = true;
        loadPage(() => current);
        loadStudent(() => current);
        return () => { current = false; };
    }, [loadPage, loadStudent]);

    const enrolment = { course_instance_id: Number.parseInt(courseId, 10) };

    const enrolAndOpen = async (lecture) => {
        setBusy(true);
        try {
            await frontendApi.post(API_ENDPOINTS.ENROLL, enrolment);
        } catch (error) {
            // 400: enrolled already, in another tab. That is what was asked for, so carry on.
            if (error.status !== 400) {
                setBusy(false);
                if (error.status === 401) redirectToLogin(router);
                else toast.error("Couldn't enrol you. Try again.");
                return;
            }
        }
        router.push(lectureHref(courseId, lecture));
    };

    const leave = async () => {
        setBusy(true);
        try {
            await frontendApi.delete(API_ENDPOINTS.UNENROLL, { body: enrolment });
            toast.success('You left this course');
            await loadStudent();
        } catch {
            toast.error("Couldn't leave the course. Try again.");
        } finally {
            setBusy(false);
        }
    };

    return {
        page,
        student,
        busy,
        retryPage: () => loadPage(),
        retryStudent: () => loadStudent(),
        enrolAndOpen,
        leave,
    };
}
