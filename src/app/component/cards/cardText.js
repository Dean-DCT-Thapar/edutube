// What the cards say, from the backend's own fields (/api/my-courses and its /continue and
// /new-lectures). The watched rule (90%) and the resume rule live in the backend; nothing here
// works them out again.

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const joined = (...parts) => parts.filter(Boolean).join(' · ');
/** Keeps a short phrase on one line: "3 weeks ago" never breaks after the 3. */
const unbroken = (text) => text?.replaceAll(' ', '\u00a0');
const number = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);

/** Seconds as m:ss or h:mm:ss, or null when the length isn't known. */
export function clock(seconds) {
    const total = Math.round(number(seconds));
    if (total <= 0) return null;
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** A progress bar's width, 0-100. Anything started shows, however little. */
export function barPercent(value) {
    const pct = Math.min(100, Math.max(0, number(value)));
    return pct > 0 ? Math.max(1, Math.round(pct)) : 0;
}

/** The lecture page. No time in the link: the player looks up the saved second itself. */
export function lectureHref(courseInstanceId, lecture) {
    const query = new URLSearchParams({ chapter: lecture.chapter_number, lecture: lecture.lecture_number });
    return `/course_page/${encodeURIComponent(courseInstanceId)}?${query}`;
}

export function courseHref(courseInstanceId) {
    return `/course-overview/${encodeURIComponent(courseInstanceId)}`;
}

/** "Up next", "6 min left" or, when the length isn't known, "62% watched". */
export function continueStatus({ state, lecture }) {
    if (state === 'next') return 'Up next';
    const length = number(lecture.duration);
    if (length > 0) {
        const left = Math.max(0, length - number(lecture.current_time));
        return `${Math.max(1, Math.round(left / 60))} min left`;
    }
    return `${barPercent(lecture.progress)}% watched`;
}

/** Lectures watched out of the course's lectures, 0-100. */
export function coursePercent(course) {
    const count = number(course.lecture_count);
    return count > 0 ? barPercent((number(course.watched_count) / count) * 100) : 0;
}

export function courseMeta(course) {
    const count = number(course.lecture_count);
    const watched = number(course.watched_count);
    let lectures = 'No lectures yet';
    if (count > 0) lectures = watched > 0 ? `${watched} of ${count} watched` : plural(count, 'lecture');
    return joined(course.course_code, course.teacher_name, unbroken(lectures));
}

/** "Today", "Yesterday", "3 days ago", "Last week", "2 weeks ago", by the reader's calendar days. */
export function whenAdded(date, now = new Date()) {
    const then = new Date(date);
    if (!date || Number.isNaN(then.getTime())) return null;
    const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
    const days = day(now) - day(then);
    if (days <= 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 14) return 'Last week';
    return `${Math.floor(days / 7)} weeks ago`;
}

export function newLectureMeta(item, now) {
    return joined(item.course_code, item.teacher_name, unbroken(whenAdded(item.created_at, now)));
}
