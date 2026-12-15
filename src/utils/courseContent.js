// Small helpers for a course's chapter list, as GET /api/courses/:id returns it: an array of
// chapters ({ chapter_number, lectures: [{ lecture_number, ... }] }), empty for a course that has
// no chapters yet.

/** The first lecture that exists, as { chapter, lecture } numbers, or null for an empty course. */
export function firstLecture(chapters) {
    if (!Array.isArray(chapters)) return null;
    const ordered = [...chapters].sort((a, b) => a.chapter_number - b.chapter_number);
    for (const chapter of ordered) {
        const lectures = Array.isArray(chapter?.lectures) ? chapter.lectures : [];
        if (lectures.length === 0) continue;
        const first = lectures.reduce((min, l) => (l.lecture_number < min.lecture_number ? l : min));
        return { chapter: chapter.chapter_number, lecture: first.lecture_number };
    }
    return null;
}

/** The lecture page link for a course's first lecture, or null if it has none. */
export function firstLectureHref(courseId, chapters) {
    const first = firstLecture(chapters);
    return first ? `/course_page/${courseId}?chapter=${first.chapter}&lecture=${first.lecture}` : null;
}

/**
 * How a failed course load should look: 'missing' when the course doesn't exist (the backend
 * says 404, or 400 for an id that isn't a number), otherwise 'failed' (worth a retry).
 */
export function courseLoadFailure(error) {
    const status = error?.status ?? error?.response?.status;
    return status === 404 || status === 400 ? 'missing' : 'failed';
}
