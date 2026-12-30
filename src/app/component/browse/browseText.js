// What Browse shows, worked out from the backend's own fields (/api/courses/browse, /api/search
// and /api/quick-search). No React here, so test/browseText.test.mjs can check it.

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const joined = (...parts) => parts.filter(Boolean).join(' · ');

export const SORTS = [
    { id: 'updated', label: 'Recently updated' },
    { id: 'code', label: 'Course code' },
    { id: 'name', label: 'Name' },
];
/** Search results also have the order the search gave them, which comes first. */
export const SEARCH_SORTS = [{ id: 'match', label: 'Best match' }, ...SORTS];

const time = (date) => Date.parse(date) || 0;
const byText = (field) => (a, b) => (
    String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'en', { numeric: true, sensitivity: 'base' })
);
const byName = byText('course_name');
const byCode = byText('course_code');
const ORDER = {
    // Courses without lectures have no date and go last.
    updated: (a, b) => time(b.latest_lecture_at) - time(a.latest_lecture_at) || byName(a, b),
    code: (a, b) => byCode(a, b) || byName(a, b),
    name: (a, b) => byName(a, b) || byCode(a, b),
};

/** A sorted copy; "match" (or anything unknown) keeps the order the courses came in. */
export function sortCourses(courses, sort) {
    return Object.hasOwn(ORDER, sort) ? [...courses].sort(ORDER[sort]) : courses;
}

/** Search results have no latest_lecture_at; the full course list does. */
export function withLatestLecture(found, allCourses) {
    const latest = new Map(allCourses.map((course) => [course.id, course.latest_lecture_at]));
    return found.map((course) => ({ ...course, latest_lecture_at: latest.get(course.id) ?? null }));
}

/** Teachers with no active course have an empty page, so search leaves them out. */
export const teachesSomething = (teacher) => Number(teacher.course_count) > 0;

/** `list` and the rows of `more` it doesn't have yet. */
export function appendNew(list, more) {
    const ids = new Set(list.map((row) => row.id));
    return [...list, ...more.filter((row) => !ids.has(row.id))];
}

/** "3 courses · 14 lectures · 1 teacher", without the kinds that have none. */
export function countText({ courses = 0, lectures = 0, teachers = 0 }) {
    return joined(
        courses > 0 && plural(courses, 'course'),
        lectures > 0 && plural(lectures, 'lecture'),
        teachers > 0 && plural(teachers, 'teacher'),
    );
}

export const lectureResultMeta = (lecture) => joined(lecture.course_code, lecture.course_name, lecture.teacher_name);
export const teacherMeta = (teacher) => plural(Number(teacher.course_count), 'course');
export const teacherHref = (id) => `/teacher/${encodeURIComponent(id)}`;

/** The line under a suggestion. A teacher's own subtitle is their email, which nobody needs here. */
export function suggestionMeta(suggestion) {
    return suggestion.type === 'teacher' ? 'Teacher' : suggestion.subtitle;
}
