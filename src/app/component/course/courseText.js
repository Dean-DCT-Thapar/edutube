// What the course page shows, worked out from the backend's own fields: /api/courses/:id (the
// chapters), /api/courses/browse (a course without chapters) and /api/my-courses/:id/progress and
// /resume (the student's side). Which lecture comes next is the backend's answer, never ours.
// No React here, so test/courseText.test.mjs can check it.
import { barPercent, continueStatus, whenAdded } from '../cards/cardText.js';

/** A lecture counts as watched at this progress (percent), as in the backend's services/resume.js. */
const WATCHED = 90;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The course's own fields: every chapter row repeats them. */
export function courseFromChapters([chapter]) {
    return {
        code: chapter.course_code,
        name: chapter.course_name,
        description: chapter.course_description,
        teacherId: chapter.teacher_id,
        teacherUserId: chapter.instructor_user_id,
        teacherName: chapter.instructor_name,
        section: chapter.instance_name,
        updatedAt: chapter.course_updated_at,
        thumb: thumbFields(chapter),
    };
}

/** The same for a course with no chapters yet, from the full course list; null if it isn't there. */
export function courseFromList(list, courseId) {
    const row = list.find((course) => String(course.id) === String(courseId));
    if (!row) return null;
    return {
        code: row.course_code,
        name: row.course_name,
        description: row.description,
        teacherId: row.teacher_id,
        teacherUserId: row.teacher_user_id,
        teacherName: row.teacher_name,
        section: null, // The list doesn't say.
        updatedAt: row.latest_lecture_at,
        thumb: thumbFields(row),
    };
}

function thumbFields(row) {
    return {
        courseTemplateId: row.course_template_id,
        thumbnailVersion: row.thumbnail_version,
        firstVideoId: row.first_video_id,
        courseCode: row.course_code,
    };
}

/** Every lecture in course order, each with its chapter's number. */
export function allLectures(chapters) {
    return chapters.flatMap(({ chapter_number, lectures }) => (
        lectures.map((lecture) => ({ ...lecture, chapter_number }))
    ));
}

/** "2.3": chapter 2, lecture 3. */
export const lectureNumber = (lecture) => `${lecture.chapter_number}.${lecture.lecture_number}`;

const RESUME_LABEL = { resume: 'Resume', next: 'Continue with', start: 'Start' };

/**
 * The main button: { label, lecture }, or null for a course without lectures. `resume` is the
 * backend's answer ({ state, lecture }); without one the button starts at the `first` lecture.
 */
export function primaryAction({ enrolled, resume, first }) {
    const lecture = resume?.lecture ?? first;
    if (!lecture) return null;
    if (!enrolled) return { label: 'Enrol and start', lecture };
    if (resume?.state === 'done') return { label: `Watch again from ${lectureNumber(lecture)}`, lecture };
    return {
        label: `${RESUME_LABEL[resume?.state] ?? 'Start'} ${lectureNumber(lecture)} · ${lecture.title}`,
        lecture,
    };
}

/** How far one lecture is, from its progress row (none if never opened): { state, text }. */
export function lectureStatus(lecture, row) {
    const progress = Number(row?.progress) || 0;
    if (progress >= WATCHED) return { state: 'watched', text: 'Watched' };
    if (progress <= 0) return { state: 'new', text: null };
    return {
        state: 'started',
        text: continueStatus({
            state: 'resume',
            lecture: { duration: lecture.duration, progress, current_time: row.current_time },
        }),
    };
}

/** "3 of 11 watched" and its bar; `rows` is a Map of lecture id to progress row. */
export function watchedSummary(lectures, rows) {
    const done = lectures.filter((l) => lectureStatus(l, rows.get(l.lecture_id)).state === 'watched').length;
    return { text: `${done} of ${lectures.length} watched`, percent: barPercent((done / lectures.length) * 100) };
}

/** "1 h 5 min" for all these lectures together, or null unless every length is known. */
export function totalLength(lectures) {
    const seconds = lectures.map((l) => Number(l.duration) || 0);
    if (!seconds.length || seconds.some((s) => s <= 0)) return null;
    const minutes = Math.max(1, Math.round(seconds.reduce((a, b) => a + b, 0) / 60));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return [h > 0 && `${h} h`, m > 0 && `${m} min`].filter(Boolean).join(' ');
}

/** "3 lectures · 42 min", or only the count when a length is missing. */
export function chapterMeta(lectures) {
    if (!lectures.length) return 'No lectures yet';
    return [plural(lectures.length, 'lecture'), totalLength(lectures)].filter(Boolean).join(' · ');
}

const FOUR_WEEKS = 28 * 24 * 60 * 60 * 1000;

/** "Yesterday" or "3 weeks ago", and the date itself once that is over four weeks back. */
export function updatedText(date, now = new Date()) {
    const recent = whenAdded(date, now);
    if (!recent || now - new Date(date) <= FOUR_WEEKS) return recent;
    return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
