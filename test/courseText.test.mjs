import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    allLectures, chapterMeta, courseFromChapters, courseFromList, lectureStatus, primaryAction, totalLength,
    updatedText, watchedSummary,
} from '../src/app/component/course/courseText.js';

const CHAPTERS = [
    {
        chapter_number: 1,
        course_code: 'CS101A',
        course_name: 'Introduction to Programming',
        course_description: 'The fundamentals.',
        teacher_id: 4,
        instructor_user_id: 9,
        instructor_name: 'Alice Johnson',
        instance_name: 'Morning Batch',
        course_updated_at: '2026-12-01T10:00:00.000Z',
        course_template_id: 7,
        thumbnail_version: 0,
        first_video_id: 'dQw4w9WgXcQ',
        lectures: [
            { lecture_id: 11, lecture_number: 1, duration: 600 },
            { lecture_id: 12, lecture_number: 2, duration: 1200 },
        ],
    },
    { chapter_number: 2, lectures: [{ lecture_id: 21, lecture_number: 1, duration: null }] },
];
const lecture = { chapter_number: 2, lecture_number: 3, title: 'Joins' };
const first = { chapter_number: 1, lecture_number: 1, title: 'Welcome' };

test('the main button says what the backend picked', () => {
    const label = (state, picked) => primaryAction({ enrolled: true, resume: { state, lecture: picked }, first }).label;
    assert.equal(label('resume', lecture), 'Resume 2.3 · Joins');
    assert.equal(label('next', lecture), 'Continue with 2.3 · Joins');
    assert.equal(label('start', first), 'Start 1.1 · Welcome');
    assert.equal(label('done', first), 'Watch again from 1.1');
});

test('the main button opens the lecture it names, enrolled or not', () => {
    assert.equal(primaryAction({ enrolled: true, resume: { state: 'next', lecture }, first }).lecture, lecture);
    assert.deepEqual(primaryAction({ enrolled: false, resume: { state: 'resume', lecture }, first }), {
        label: 'Enrol and start',
        lecture,
    });
    assert.equal(primaryAction({ enrolled: false, first }).lecture, first);
});

test('without an answer the button starts at the first lecture, and an empty course has none', () => {
    assert.equal(primaryAction({ enrolled: true, first }).label, 'Start 1.1 · Welcome');
    assert.equal(primaryAction({ enrolled: true, resume: null, first: undefined }), null);
});

test('a lecture is watched from 90%, started above 0', () => {
    const lec = { duration: 600 };
    assert.deepEqual(lectureStatus(lec, undefined), { state: 'new', text: null });
    assert.deepEqual(lectureStatus(lec, { progress: 0, current_time: 0 }), { state: 'new', text: null });
    assert.deepEqual(lectureStatus(lec, { progress: 50, current_time: 300 }), { state: 'started', text: '5 min left' });
    assert.equal(lectureStatus(lec, { progress: 89.9, current_time: 539 }).state, 'started');
    assert.deepEqual(lectureStatus(lec, { progress: 90, current_time: 540 }), { state: 'watched', text: 'Watched' });
    // No known length: how much was watched instead.
    assert.equal(lectureStatus({ duration: null }, { progress: 42, current_time: 300 }).text, '42% watched');
});

test('the meter counts watched lectures of this course only', () => {
    const rows = new Map([
        [11, { progress: 100 }],
        [12, { progress: 89 }],
        [99, { progress: 100 }],
    ]);
    assert.deepEqual(watchedSummary(allLectures(CHAPTERS), rows), { text: '1 of 3 watched', percent: 33 });
    assert.deepEqual(watchedSummary(allLectures(CHAPTERS), new Map()), { text: '0 of 3 watched', percent: 0 });
});

test('a total length needs every length', () => {
    assert.equal(totalLength(CHAPTERS[0].lectures), '30 min');
    assert.equal(totalLength(allLectures(CHAPTERS)), null);
    assert.equal(totalLength([]), null);
    assert.equal(totalLength([{ duration: 3900 }]), '1 h 5 min');
    assert.equal(totalLength([{ duration: 3599 }]), '1 h');
    assert.equal(totalLength([{ duration: 10 }]), '1 min');
});

test('a chapter says how many lectures it has, and how long when known', () => {
    assert.equal(chapterMeta(CHAPTERS[0].lectures), '2 lectures · 30 min');
    assert.equal(chapterMeta(CHAPTERS[1].lectures), '1 lecture');
    assert.equal(chapterMeta([]), 'No lectures yet');
});

test('the course comes from its chapters, or from the course list when it has none', () => {
    const thumb = { courseTemplateId: 7, thumbnailVersion: 0, firstVideoId: 'dQw4w9WgXcQ', courseCode: 'CS101A' };
    const course = courseFromChapters(CHAPTERS);
    assert.equal(course.name, 'Introduction to Programming');
    assert.equal(course.section, 'Morning Batch');
    assert.deepEqual([course.teacherId, course.teacherUserId], [4, 9]);
    assert.deepEqual(course.thumb, thumb);

    const row = {
        id: 5, course_code: 'UEC310', course_name: 'Digital Electronics', teacher_id: 4, teacher_user_id: 9,
        teacher_name: 'Alice Johnson', latest_lecture_at: null,
    };
    assert.equal(courseFromList([{ id: 1 }, row], '5').name, 'Digital Electronics');
    assert.equal(courseFromList([row], '6'), null);
});

test('an old update shows its date', () => {
    const now = new Date(2026, 11, 30, 12);
    assert.equal(updatedText(new Date(2026, 11, 29, 9), now), 'Yesterday');
    assert.equal(updatedText(new Date(2026, 11, 5, 9), now), '3 weeks ago');
    assert.equal(updatedText(new Date(2026, 2, 12, 9), now), '12 Mar 2026');
    assert.equal(updatedText(null, now), null);
});
